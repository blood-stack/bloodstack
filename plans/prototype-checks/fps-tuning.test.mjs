import assert from 'node:assert/strict'
import test from 'node:test'
import {qualityControl,bufferSize} from '../prototype/bullet/runtime.js'

// The published Bullet runtime returns a quality level number; the buffer
// decides where that level lands in pixels. Feed frame timestamps the way
// main.js does: one call per drawn frame, judged inside the controller.
function drive(adapt,ms,frames,mode='auto') {
  let level = 0
  for (let i=0; i<frames; i++) level = adapt(ms,mode)
  return level
}

test('Auto holds level 0 on steady 60 Hz frames and keeps the native buffer',()=>{
  const adapt = qualityControl()
  assert.equal(drive(adapt,16.7,6*60),0)
  assert.deepEqual(bufferSize(1920,1080,1,0), [1920,1080])
})

test('Auto steps one level up when 60 Hz frames keep missing',()=>{
  const adapt = qualityControl()
  assert.equal(drive(adapt,25,60),1)
})

test('Auto reaches level 4 when every level misses the display',()=>{
  const adapt = qualityControl()
  assert.equal(drive(adapt,380,64),4)
})

test('Auto gives detail back after a clean run',()=>{
  const adapt = qualityControl()
  assert.equal(drive(adapt,25,360),4)
  assert.equal(drive(adapt,16.67,2000),0)
})

test('A fixed preset pins its level until Auto takes over',()=>{
  const adapt = qualityControl()
  assert.equal(adapt(16.7,'medium'),2)
  assert.equal(adapt(16.7,'medium'),2)
  assert.equal(adapt(16.7,'auto'),0)
  assert.equal(drive(adapt,16.7,360),0)
})

test('The buffer keeps a fixed pixel budget and never exceeds the 8.29 MP ceiling',()=>{
  const [w,h] = bufferSize(3840,2160,1,0)
  assert.deepEqual([w,h], [3840,2160])
  assert.ok(w*h <= 8294400+3840,'capped at the ceiling')
  const widths = [0,1,2,4].map(level => bufferSize(1920,1080,1,level)[0])
  assert.ok(widths.every((n,i) => !i || n <= widths[i-1]),'no level raises the buffer')
  assert.ok(widths[3] < widths[0],'level 4 lowers the buffer')
  const phone = bufferSize(390,844,3,0)
  assert.ok(phone[0] <= 780,'caps device pixel ratio at 2')
})
