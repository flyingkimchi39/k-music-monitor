export const HOUR = 3600000;
const MIN = 60000;

// Only measured points for the same video. Don't fill holes when it leaves the chart.
export function accumulate(previous, rows, time) {
  const history = (Array.isArray(previous) ? previous : [])
    .filter(p => p.t > time - 26 * HOUR && p.t < time);
  const point = {t:time, values:Object.fromEntries(rows.map(v=>[v.videoId,[v.views,v.rank]]))};
  history.push(point);
  return history;
}

export function windowFor(history, id) {
  const last = history.at(-1);
  if (!last?.values[id]) return {bars:[],day:null,peak:null};
  const marks = Array.from({length:25}, (_,i)=>{
    const target = last.t - (24-i)*HOUR;
    let chosen=null, distance=12*MIN;
    for(const p of history) {
      const d=Math.abs(p.t-target);
      if (p.values[id] && d<=distance) {
        chosen={time:p.t, views:p.values[id][0], rank:p.values[id][1]};
        distance=d;
      }
    }
    return chosen;
  });
  function between(a,b,span) {
    if(!a||!b||Math.abs(b.time-a.time-span)>12*MIN)return null;
    return {start:a.time,end:b.time,change:b.views-a.views,move:a.rank-b.rank};
  }
  const bars=marks.slice(1).map((end,i)=>between(marks[i],end,HOUR));
  const peak=bars.reduce((best,b)=>b&&b.change>0&&(!best||b.change>best.change)?b:best,null);
  return {bars,day:between(marks[0],marks[24],24*HOUR),peak};
}
