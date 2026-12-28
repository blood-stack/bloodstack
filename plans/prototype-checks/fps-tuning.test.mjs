import assert from 'node:assert/strict'
import test from 'node:test'
import {qualityControl,bufferSize} from '../prototype/bullet/runtime.js'

// Feed frame delivery timestamps the way main.js does: one call per drawn
// frame, one-second windows judged inside the controller.
function drive(adapt,ms,frames,mode='auto') {
  let state = {level:0,scale:1}
  for (let i=0; i<frames; i++) state = adapt(ms,mode)
  return state
}

test('Auto spends spare budget on render scale at the top level and stops at 1.5',()=>{
  const adapt = qualityControl()
  const state = drive(adapt,16.7,6*60)
  assert.deepEqual(state,{level:0,scale:1.5})
})

test('Ordinary 60 Hz jitter stays clean and keeps upscaling',()=>{
  const adapt = qualityControl()
  let state = {level:0,scale:1}
  for (let i=0; i<6*60; i++) state = adapt(i%2 ? 19 : 16.7,'auto')
  assert.equal(state.level,0)
  assert.equal(state.scale,1.5)
})

test('A miss gives resolution back before it gives up a preset level',()=>{
  const adapt = qualityControl()
  drive(adapt,16.7,6*60)
  let state = drive(adapt,40,25)
  assert.equal(state.level,0, 'level survives while over-scale is above 1')
  assert.ok(state.scale < 1.5,'first miss lowered render scale')
  state = drive(adapt,40,25)
  assert.equal(state.level,0)
  assert.equal(state.scale,1)
  state = drive(adapt,40,25)
  assert.equal(state.level,2,'near half the display rate drops two levels')
})

test('A level only steps up after the render scale has maxed',()=>{
  const adapt = qualityControl()
  drive(adapt,40,25)
  drive(adapt,40,25)
  assert.equal(drive(adapt,40,25).level,4)
  let state = drive(adapt,16.7,5*60)
  assert.equal(state.level,4,'level waits for scale 1.5')
  assert.equal(state.scale,1.5)
  state = drive(adapt,16.7,60)
  assert.deepEqual(state,{level:3,scale:1})
})

test('Lateness follows the measured refresh interval, not a fixed 17.2 ms',()=>{
  const adapt = qualityControl()
  drive(adapt,8.3,121*6)
  assert.equal(drive(adapt,8.3,121).scale,1.5)
  const state = drive(adapt,12,84)
  assert.ok(state.scale < 1.5,'12 ms frames miss an 8.3 ms display')
})

test('A manual preset pins the level and scale, and Auto restarts from there',()=>{
  const adapt = qualityControl()
  assert.deepEqual(adapt(16.7,'medium'),{level:2,scale:1})
  assert.deepEqual(adapt(16.7,'medium'),{level:2,scale:1})
  assert.deepEqual(adapt(16.7,'auto'),{level:0,scale:1})
  const state = drive(adapt,16.7,6*60)
  assert.deepEqual(state,{level:0,scale:1.5})
})

test('The buffer keeps a fixed pixel budget and never exceeds the 8.29 MP ceiling',()=>{
  const [w,h] = bufferSize(3840,2160,1,0,'epic',1.5)
  assert.ok(w*h <= 8294400+3840,'capped at the ceiling')
  const low = bufferSize(1920,1080,1,4,'auto',1)
  const raised = bufferSize(1920,1080,1,4,'auto',1.5)
  assert.ok(raised[0]*raised[1] > low[0]*low[1],'scale enlarges the buffer')
  const phone = bufferSize(390,844,3,0,'auto',1)
  assert.ok(phone[0] <= 780,'caps device pixel ratio at 2')
  assert.ok(bufferSize(1920,1080,1,0,'auto',1)[0] >= bufferSize(1920,1080,1,1,'auto',1)[0])
})
