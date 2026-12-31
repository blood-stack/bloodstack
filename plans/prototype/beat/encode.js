import {frames} from './frames.js'
import {Muxer, ArrayBufferTarget} from './mp4-muxer.mjs'

const load = path => fetch(path).then(response => response.arrayBuffer())
self.onmessage = async ({data:png}) => {
  const width = 1920, height = 1080
  const target = new ArrayBufferTarget()
  const muxer = new Muxer({target,video:{codec:'avc',width,height,frameRate:60},fastStart:'in-memory'})
  let encoder, failure
  try {
    encoder = new VideoEncoder({
      output: (chunk,meta) => muxer.addVideoChunk(chunk,meta),
      error: error => { failure = error }
    })
    encoder.configure({codec:'avc1.64002a',width,height,bitrate:8000000,framerate:60,avc:{format:'avc'}})
    const [beat,fluid] = await Promise.all([load('./beat.wasm'),load('./fluid.wasm')])
    let i = 0
    const time = n => Math.round(n*1000000/60)
    for await (const pixels of frames(beat,fluid,png)) {
      if (failure) throw failure
      const frame = new VideoFrame(pixels,{format:'RGBA',codedWidth:width,codedHeight:height,
        timestamp:time(i),duration:time(i+1)-time(i)})
      try { encoder.encode(frame,{keyFrame:i%120===0}) } finally { frame.close() }
      if (++i%12===0) {
        await encoder.flush()
        postMessage({progress:i/240})
      }
    }
    muxer.finalize()
    postMessage({mp4:target.buffer},[target.buffer])
  } catch (error) {
    postMessage({error:error.message})
  } finally {
    if (encoder?.state === 'configured') encoder.close()
  }
}
