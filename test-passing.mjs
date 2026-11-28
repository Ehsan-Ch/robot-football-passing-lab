import test from 'node:test';
import assert from 'node:assert/strict';
import {ballTime,ballPosition,defenderTime,evaluate,compare,generatedScene,benchmark,PRESSURE,PRESETS} from './passing.mjs';

test('ball position arrives at its target at the predicted time and stops there',()=>{
  for(const d of [0,1,4,8]){
    const p=ballPosition([1,2],[1+d,2],ballTime(d));
    assert.ok(Math.abs(p[0]-1-d)<1e-10);
    assert.deepEqual(ballPosition([1,2],[1+d,2],100),[1+d,2]);
  }
  assert.equal(ballTime(20),null);
});
test('defender’s footprint and reaction delay are handled separately',()=>{
  assert.equal(defenderTime([0.05,0],[0,0],PRESSURE.ordinary),0);
  assert.ok(defenderTime([1,0],[0,0],PRESSURE.ordinary)>PRESSURE.ordinary.reaction);
});
test('a defender in the passing lane intercepts, while an open pass arrives',()=>{
  const result=compare(PRESETS.press,PRESSURE.ordinary);
  assert.equal(result.nearest.success,false);
  assert.equal(result.nearest.intercept.index,0);
  assert.equal(result.margin.success,true);
  assert.ok(evaluate({ball:[0,0],defenders:[[0,5]]},[3,0],PRESSURE.ordinary).success);
});
test('paired benchmark is deterministic and accounts for every scenario',()=>{
  assert.deepEqual(generatedScene(101),generatedScene(101));
  for(const pressure of Object.values(PRESSURE)){
    const result=benchmark(pressure);
    assert.deepEqual(result,benchmark(pressure));
    assert.equal(result.bothBlocked+result.margin+result.nearestOnly,result.count);
    assert.equal(result.margin-result.nearest,result.marginOnly-result.nearestOnly);
    assert.ok(result.margin>=result.nearest);
    assert.ok(result.changed>0);
  }
});
