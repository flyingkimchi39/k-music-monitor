import {getCache} from '@vercel/functions';
import {accumulate} from '../../../public/monitor/history.mjs';

export const dynamic = 'force-dynamic';
export const preferredRegion = 'iad1';
export const maxDuration = 25;
const markets = 'kr jp us ca gb th id ph vn tw br in au mx fr'.split(' ');
const YT = 'https://k-music-monitor.vercel.app/api/youtube';
const pending = new Map();

async function getJson(url) {
  const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8500),redirect:'error'});
  if(!res.ok) throw new Error('upstream_http_'+res.status);
  return res.json();
}
function count(x) {return Number.isSafeInteger(x)&&x>=0 ? x : null;}
async function videos() {
  const key=process.env.YOUTUBE_API_KEY;
  let chart;
  if (key) {
    try {
      const data=await getJson('https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&regionCode=KR&videoCategoryId=10&maxResults=50&key='+encodeURIComponent(key));
      chart=data.items?.map((item,i)=>({rank:i+1, videoId:item.id,title:item.snippet.title,channel:item.snippet.channelTitle,
        views:Number(item.statistics.viewCount),likes:Number(item.statistics.likeCount),comments:Number(item.statistics.commentCount)}));
    } catch { /* The existing public K-Music API is an independent fallback. */ }
  }
  if (!chart?.length) chart=(await getJson(YT)).chart;
  const seen=new Set();
  const rows=[];
  for(const v of (Array.isArray(chart)?chart:[]).slice(0,50)) {
    if(!/^[a-zA-Z0-9_-]{11}$/.test(v?.videoId)||seen.has(v.videoId)||count(v.views)===null||
      !count(v.rank)||v.rank>50||typeof v.title!=='string'||typeof v.channel!=='string') continue;
    seen.add(v.videoId);
    rows.push({rank:v.rank,videoId:v.videoId,title:v.title.slice(0,200),channel:v.channel.slice(0,150),views:v.views,likes:count(v.likes),comments:count(v.comments)});
  }
  if (!rows.length) throw new Error('empty_chart');
  return rows;
}
async function songs(cc) {
  const {feed}=await getJson('https://rss.marketingtools.apple.com/api/v2/'+cc+'/music/most-played/100/songs.json');
  const rows=feed.results.slice(0,100).flatMap((s,i)=>{
    if(!/^\d+$/.test(s.id)||!/^https:\/\/music\.apple\.com\//.test(s.url)||
      !/^https:\/\/[a-z\d-]+\.mzstatic\.com\//.test(s.artworkUrl100))return [];
    return [{rank:i+1,id:s.id,title:s.name,artist:s.artistName,cover:s.artworkUrl100,url:s.url}];
  });
  if(!rows.length) throw new Error('empty_chart');
  return rows;
}
async function cached(key,generate) {
  if(pending.has(key))return pending.get(key);
  const fn=generate().finally(()=>pending.delete(key));
  pending.set(key,fn);
  return fn;
}
async function read(cache,key) {
  return cached(key,async()=>{
    const isYT=key==='youtube';
    const previous=await cache.get(key).catch(()=>null);
    const age=previous ? Date.now()-previous.time : Infinity;
    if(age<(isYT?8:30)*60000) return previous;
    try {
      const rows=await (isYT?videos():songs(key));
      const time=Date.now();
      const value={rows,time,...(isYT?{history:accumulate(previous?.history,rows,time)}:{})};
      try {await cache.set(key,value,{ttl:isYT?100800:21600});}
      catch {return {...value,unsaved:true};}
      return value;
    } catch {
      if(age<(isYT?24:6)*3600000) return {...previous,stale:true};
      return null;
    }
  });
}

export async function GET(req) {
  const feed=new URL(req.url).searchParams.get('feed');
  if(!['youtube','apple'].includes(feed))return Response.json({error:'unknown_feed'},{status:400});
  const cache=getCache({namespace:'music-v4'});
  let data;
  if(feed==='youtube')data=await read(cache,'youtube');
  else {
    const lists=await Promise.all(markets.map(cc=>read(cache,cc)));
    if(lists.some(Boolean))data={markets:Object.fromEntries(markets.map((cc,i)=>[cc,lists[i]]))};
  }
  if(!data) return Response.json({error:'chart_unavailable',feed},{status:503,headers:{'Cache-Control':'no-store'}});
  return Response.json(data,{headers:{'Cache-Control':'public, max-age=20, s-maxage=90, stale-while-revalidate=30'}});
}
