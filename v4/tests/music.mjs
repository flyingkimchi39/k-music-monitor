import assert from 'node:assert/strict';
import {HOUR,accumulate,windowFor} from '../public/monitor/history.mjs';
const start=1770000000000;
let history=[];
for(let hour=0;hour<=24;hour++){
  const v={videoId:'v1',views:100+hour*10+(hour>=14?150:0),rank:30-hour};
  history=accumulate(history,hour===5?[]:[v],start+hour*HOUR);
}
const w=windowFor(history,'v1');
assert.equal(w.bars.length,24);
assert.equal(w.day.change,390);
assert.equal(w.day.move,24);
assert.equal(w.peak.change,160);
assert.equal(w.peak.end,start+14*HOUR);
assert.equal(w.bars[4],null);
assert.equal(w.bars[5],null);
assert.equal(w.bars.at(-1).change,10);
assert.equal(windowFor(history.slice(1),'v1').day,null);
assert.equal(windowFor(history.slice(-1),'v1').peak,null);
assert.equal(windowFor(history,'v2').day,null);
assert.equal(accumulate(history,[],start+51*HOUR).length,1);
const gap=history.slice(-2);
gap[1].t+=13*60000;
assert.equal(windowFor(gap,'v1').bars.at(-1),null);
console.log('Measured hourly changes, missing intervals, 24h totals and expiry passed');
