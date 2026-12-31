// Bind the two Blood modules. Airlock uses a 224 × 104 normal field.
export async function* frames(beat, fluid, png) {
  const [{instance:{exports:b}}, {instance:{exports:s}}] = await Promise.all(
    [beat,fluid].map(bytes => WebAssembly.instantiate(bytes)))
  b.__wasm_call_ctors?.()
  const allocate = (module,n) => {
    const address = module.blood_alloc(n,16)
    if (!address) throw Error('Frame allocation failed')
    return address
  }
  const cells = 224*104, count = 1536, grains = count*5, size = 1920*1080*4
  const drops = allocate(s,count*s.airlock_particle_size())
  const field = allocate(s,cells*12), surface = allocate(s,cells*4)
  const marks = allocate(s,grains*s.airlock_grain_size())
  s.airlock_pour(drops,count)
  s.airlock_seed(drops,count,marks,grains,field,cells*3)
  const source = allocate(b,png.length), base = allocate(b,size), output = allocate(b,size)
  const pool = allocate(b,cells*4), intro = allocate(b,cells*4*60)
  new Uint8Array(b.memory.buffer,source,png.length).set(png)
  if (b.unpack(source,png.length,base) !== size) throw Error('Invalid poster')
  for (let i=0; i<300; i++) {
    s.airlock_flow(drops,count,448,208,0,0,0,i*.55/60,.55)
    s.airlock_grains(drops,count,marks,grains,field,cells*3,.55)
    s.airlock_surface(drops,count,field,cells*3,surface,cells*4)
    const head = intro+i%60*cells*4
    new Uint8Array(b.memory.buffer,i<60 ? head : pool,cells*4)
      .set(new Uint8Array(s.memory.buffer,surface,cells*4))
    if (i<60) continue
    b.frame(base,pool,head,output,i-60)
    yield new Uint8Array(b.memory.buffer,output,size)
  }
}
