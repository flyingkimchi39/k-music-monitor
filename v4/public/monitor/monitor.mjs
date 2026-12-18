import {windowFor} from './history.mjs';
import {mountGeo} from './geo.mjs';
const $ = id=>document.getElementById(id);
const ko = new URLSearchParams(location.search).get('lang')==='ko';
const t=(en,kr)=>ko?kr:en;
const marketNames=new Intl.DisplayNames([ko?'ko':'en'],{type:'region'});
const countries='kr jp us ca gb th id ph vn tw br in au mx fr'.split(' ');
const name=cc=>marketNames.of(cc.toUpperCase());
const num=n=>Number.isFinite(n)?n.toLocaleString('en-US'):'—';
const delta=n=>n==null?'—':(n>0?'+':'')+num(n);
const stamp=(ms,date=false)=>new Intl.DateTimeFormat(ko?'ko-KR':'en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hourCycle:'h23',...(date?{month:'short',day:'2-digit'}:{})}).format(ms);
function el(tag,cls='',text=''){
  const item=document.createElement(tag);
  item.className=cls;
  item.textContent=text;
  return item;
}
function external(url,text){
  const a=el('a','',text);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}
function cover(row,apple,large=false){
  const im=el('img');
  im.alt='';im.loading=large?'eager':'lazy';
  im.src=apple?row.cover.replace('100x100bb',large?'300x300bb':'100x100bb'):'https://i.ytimg.com/vi/'+row.videoId+'/mqdefault.jpg';
  im.onerror=()=>{
    im.onerror=null;
    if(apple&&large)im.src=row.cover;
    else im.style.visibility='hidden';
  };
  return im;
}
const state={a:null,y:null};
let cc='kr', updating=false;
const visible={a:10,y:10},picked={a:'',y:''};
document.documentElement.lang=ko?'ko':'en';
$('lang').textContent=t('한국어','English');
$('lang').onclick=()=>location.assign(ko?'/music':'/music?lang=ko');
$('home').textContent=t('Portfolio','포트폴리오');
$('yt-link').textContent=t('Daily chart ↗','공식 일간 차트 ↗');
$('market').setAttribute('aria-label',t('Chart country','차트 국가'));
for (const code of countries) $('market').add(new Option(name(code)+' · '+code.toUpperCase(),code));
$('sort').setAttribute('aria-label',t('Sort videos','영상 정렬'));
for (const [k,label] of [['rank',t('Popular in Korea','한국 인기 순위')],['views',t('Total views','누적 조회수')],['hour',t('1h change','1시간 증가량')],['day',t('24h change','24시간 증가량')]]) $('sort').add(new Option(label,k));
$('a-title').textContent=t('Top 100 songs','인기곡 100');
$('personal-label').textContent=t('My channel · Views by country from YouTube Studio CSV','내 채널의 국가별 조회수 보기 · YouTube Studio CSV');
$('about-label').textContent=t('Sources and measurement','출처와 집계 방법');
mountGeo($('geo'),ko);
for(const [label,link,explain] of [
  ['Apple Music','https://rss.marketingtools.apple.com/',t('Public Most Played charts for 15 storefronts. Cross-country comparisons use the same Apple song ID. Different editions can have different IDs. A higher rank does not imply more streams.','15개국 인기곡 차트에서 Apple Music 곡 ID가 같은 항목의 순위를 비교합니다. 발매 버전에 따라 ID가 다를 수 있고, 나라별 순위만으로 재생 횟수를 비교할 수는 없습니다.')],
  ['YouTube','https://developers.google.com/youtube/v3/docs/videos/list',t('The Korea mostPopular music feed comes through the K-Music API. Views, likes and comments are worldwide totals. The separate official daily chart uses different criteria.','K-Music API를 통해 유튜브의 한국 음악 카테고리 인기 목록을 가져옵니다. 조회수, 좋아요, 댓글은 전 세계 누적 수치입니다. 공식 일간 차트와는 집계 기준이 다릅니다.')],
  [t('Observation times','관측 시각'),'https://github.com/flyingkimchi39/k-music-monitor',t('Korea Standard Time. Changes use the nearest measured totals within 12 minutes of each hourly boundary. Missing intervals stay blank. View corrections can be negative. Only videos present in both snapshots are compared. The peak is the largest observed hourly increase in the last day.','한국 시각을 기준으로 1시간 전과 24시간 전의 가장 가까운 관측값을 비교합니다. 오차가 12분을 넘거나 영상이 목록에서 빠진 구간은 비웁니다. 유튜브가 조회수를 조정하면 증가량이 음수로 표시될 수 있습니다. 최근 24시간 중 확인된 구간에서 가장 많이 늘어난 시간을 표시합니다.')]
]){
  const p=el('p');p.append(external(link,label+' ↗'),document.createTextNode('  '+explain));$('about').append(p);
}
function rankings(song){
  return countries.flatMap(id=>{
    const track=state.a.markets[id]?.rows.find(x=>x.id===song.id);
    return track?[{id,rank:track.rank}]:[];
  }).sort((a,b)=>a.rank-b.rank);
}
function describe(row,apple){
  const hero=el('div','hero');
  const url=apple?row.url:'https://www.youtube.com/watch?v='+row.videoId;
  const art=external(url,'');art.setAttribute('aria-label',row.title);art.append(cover(row,apple,true));
  const info=el('div');
  info.append(el('span','eyebrow',(apple?name(cc):t('Korea','한국'))+'  #'+row.rank));
  const title=el('h3');title.append(external(url,row.title+' ↗'));title.title=row.title;
  info.append(title,el('p','sub',apple?row.artist:row.channel));
  hero.append(art,info);return hero;
}
function selectMarket(id,songId=''){
  cc=id;$('market').value=id;picked.a=songId;$('a-search').value='';visible.a=10;paint('a');
}
$('market').onchange=e=>selectMarket(e.target.value);
function songDetail(row){
  const detail=$('a-detail'),list=rankings(row),chips=el('div','country');
  chips.append(el('strong','',t('Chart positions','국가별 순위')));
  for(const {id,rank} of list){
    const b=el('button','',name(id)+' #'+rank);
    b.onclick=()=>selectMarket(id,row.id);chips.append(b);
  }
  detail.replaceChildren(describe(row,true),chips);
}
function videoDetail(row,w){
  const detail=$('y-detail'),kpis=el('div','kpi'),trend=el('div','trend');
  for(const [label,v,measured] of [[t('Global views','전 세계 조회수'),num(row.views),true],[t('Last hour','최근 1시간'),delta(w.bars.at(-1)?.change),w.bars.at(-1)],[t('Last 24 h','최근 24시간'),delta(w.day?.change),w.day]]){
    const stat=el('div');stat.append(el('span','',label),el('b',measured?'':'wait',measured?v:t('Collecting','수집 중')));
    if(measured?.start)stat.title=stamp(measured.start,true)+' – '+stamp(measured.end,true)+' KST';
    kpis.append(stat);
  }
  const movement=w.day||w.bars.at(-1);
  const difference=movement?(w.day?'24h ':'1h ')+(movement.move>0?'▲ '+movement.move:movement.move<0?'▼ '+Math.abs(movement.move):t('Unchanged','순위 유지')):'';
  const caption=el('p','',t('Likes ','좋아요 ')+num(row.likes)+'  ·  '+t('Comments ','댓글 ')+num(row.comments)+(difference?'  ·  '+difference:''));
  trend.append(caption);
  if(w.bars.some(Boolean)){
    const bars=el('div','bars'), info=el('p');
    const high=Math.max(1,...w.bars.map(b=>Math.abs(b?.change||0)));
    const label=b=>stamp(b.start,true)+' – '+stamp(b.end)+' KST   '+delta(b.change);
    for (const b of w.bars){
      const btn=el('button');
      if(!b){btn.disabled=true;btn.setAttribute('aria-label',t('No observation','관측값 없음'));}
      else {
        btn.style.height=Math.max(7,100*Math.abs(b.change)/high)+'%';
        if(b.change<0)btn.className='neg';
        btn.title=label(b);btn.setAttribute('aria-label',label(b));
        btn.onfocus=btn.onmouseenter=btn.onclick=()=>{info.textContent=label(b);};
      }
      bars.append(btn);
    }
    info.textContent=w.peak?t('Peak hour · ','최다 증가 구간 · ')+label(w.peak):t('Hourly changes · Last 24 hours','최근 24시간 · 시간대별 조회수 증감');
    trend.append(bars,info);
  }else trend.append(el('p','',t('Hourly changes appear after the first hour of observations.','첫 관측 후 1시간부터 시간대별 증가량을 표시합니다.')));
  if(w.day)trend.append(el('p','',t('24 h window  ','24시간 비교  ')+stamp(w.day.start,true)+' – '+stamp(w.day.end,true)+' KST'));
  detail.replaceChildren(describe(row,false),kpis,trend);
}
function paint(k){
  const a=k==='a',src=a?state.a?.markets[cc]:state.y;
  const list=$(k+'-list'),more=$(k+'-more'),head=$(k+'-detail');
  const title=$(k+'-caption'),source=$(k+'-source');
  list.replaceChildren();more.hidden=true;
  if(!src){
    head.replaceChildren(el('p','empty',t('Chart unavailable. Try another market or refresh.','목록을 불러오지 못했습니다. 다른 국가를 선택하거나 새로고침해 주세요.')));
    title.textContent='';source.textContent='';return;
  }
  const available=a?Object.values(state.a.markets).filter(Boolean).length:0;
  title.textContent=(src.stale?t('Saved chart · ','이전 차트 · '):'')+(a?t('Most played · '+available+' countries','인기곡 순위 · '+available+'개국 비교'):t('Korea music videos · Worldwide counts','한국 인기 음악 영상 · 전 세계 누적 수치'))+'  ·  '+stamp(src.time)+' KST';
  source.textContent=a?t('Compare matching song IDs by rank. Play counts are private.','같은 곡의 국가별 순위를 비교합니다. 재생 횟수는 공개되지 않습니다.'):t('Select a video to inspect measured changes. Times are in KST.','영상을 선택하면 시간대별 조회수 변화를 볼 수 있습니다. 모든 시각은 한국 기준입니다.');
  if(!a&&src.unsaved)source.textContent=t('Live values only. Observation storage unavailable.','현재 관측값을 저장할 수 없어 최신 수치만 표시합니다.');
  const id=row=>a?row.id:row.videoId;
  const q=$(k+'-search').value.toLowerCase().trim();
  const sort=$('sort').value;
  const rows=src.rows.filter(r=>(r.title+' '+(a?r.artist:r.channel)).toLowerCase().includes(q));
  const windows=new Map();
  if(!a){
    for(const r of rows)windows.set(r.videoId,windowFor(src.history,r.videoId));
    const key=r=>sort==='views'?r.views:sort==='day'?windows.get(r.videoId).day?.change:windows.get(r.videoId).bars.at(-1)?.change;
    if(sort!=='rank')rows.sort((r,s)=>(key(s)??-Infinity)-(key(r)??-Infinity)||r.rank-s.rank);
  }
  if(!rows.length){head.replaceChildren(el('p','empty',t('No matches. Try a different title or artist.','검색 결과가 없습니다. 다른 곡명이나 가수 이름을 입력해 주세요.')));return;}
  const current=rows.find(r=>id(r)===picked[k])||rows[0];
  if(a)songDetail(current);else videoDetail(current,windows.get(id(current)));
  for(const row of rows.slice(0,visible[k])){
    const btn=el('button','item');
    btn.setAttribute('aria-pressed',String(row===current));
    btn.title=row.title;
    const song=el('span','song');
    song.append(el('b','',row.title),el('small','',a?row.artist:row.channel));
    const stat=el('span','stat');
    if(a){
      const best=rankings(row)[0];
      stat.append(el('span','',name(best.id)+' #'+best.rank),el('small','',t('Best rank','최고 순위')));
    }else{
      const win=windows.get(id(row));
      const interval=sort==='hour'?win.bars.at(-1):win.day;
      const period=sort==='hour'?'1h':'24h';
      stat.append(document.createTextNode(num(row.views)),el('small','',interval?period+' '+delta(interval.change):(sort==='hour'||sort==='day'?t('Collecting','수집 중'):t('Global views','누적 조회수'))));
    }
    btn.append(el('span','rank',String(row.rank)),cover(row,a),song,stat);
    btn.onclick=()=>{
      picked[k]=id(row);
      list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      btn.setAttribute('aria-pressed','true');
      if(a)songDetail(row);else videoDetail(row,windows.get(id(row)));
      if(head.getBoundingClientRect().top<0)head.parentElement.scrollIntoView({block:'start'});
    };
    list.append(btn);
  }
  more.hidden=rows.length<=visible[k];
  more.textContent=t('Show more','더 보기')+'  ·  '+Math.min(visible[k],rows.length)+' / '+rows.length;
}
for (const key of ['a','y']){
  const field=$(key+'-search');
  field.placeholder=key==='a'?t('Song or artist','곡명 또는 가수'):t('Video or channel','영상 또는 채널');
  field.setAttribute('aria-label',field.placeholder);
  field.oninput=()=>{picked[key]='';visible[key]=10;paint(key);};
  $(key+'-more').onclick=()=>{visible[key]+=20;paint(key);};
  $('tab-'+key).onclick=()=>{
    document.body.classList.toggle('show-yt',key==='y');
    for(const k of ['a','y'])$('tab-'+k).setAttribute('aria-pressed',String(k===key));
  };
}
$('sort').onchange=()=>{picked.y='';paint('y');};
async function load(key){
  if(!state[key])$(key+'-detail').replaceChildren(el('p','empty',t('Loading chart…','차트를 불러오는 중입니다…')));
  try {
    const res=await fetch('/api/music?feed='+(key==='a'?'apple':'youtube'),{signal:AbortSignal.timeout(23000)});
    if(!res.ok)throw new Error('feed');
    state[key]=await res.json();
    if(key==='a'&&!state.a.markets[cc]&&!picked.a)selectMarket(countries.find(c=>state.a.markets[c]));
  }catch{
    if(state[key]){
      const prev=key==='a'?Object.values(state.a.markets):[state.y];
      for(const v of prev)if(v)v.stale=true;
    }
  }
  paint(key);
}
async function refresh(){
  if(updating)return;
  updating=true;$('refresh').disabled=true;
  $('refresh').textContent=t('↻ Refresh','↻ 새로고침');
  $('stamp').textContent=t('Checking charts…','차트 확인 중…');
  try{
    await Promise.all([load('y'),load('a')]);
    const missing=!state.y||state.y.stale||!state.a||Object.values(state.a.markets).some(x=>!x||x.stale);
    $('stamp').className=missing?'warn':'';
    $('stamp').textContent=(missing?t('Partial data','일부 차트 갱신 지연'):t('Charts updated','차트 확인 완료'))+'  ·  '+stamp(Date.now(),true)+' KST';
  }finally{updating=false;$('refresh').disabled=false;}
}
$('refresh').onclick=refresh;
refresh();
setInterval(()=>{if(!document.hidden)refresh();},600000);
