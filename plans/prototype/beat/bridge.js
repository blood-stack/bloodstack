// A fresh instance per submission releases the encoder's scratch memory with the request.
export async function connect(module, username, start, end) {
  const {exports: wasm} = await WebAssembly.instantiate(module)
  wasm.__wasm_call_ctors?.()
  const memory = (ptr, length) => new Uint8Array(wasm.memory.buffer, ptr, length)
  function allocate(length) {
    const ptr = wasm.blood_alloc(length, 16) >>> 0
    if (!ptr) throw Error('WebAssembly allocation failed')
    return ptr
  }
  function write(bytes, capacity) {
    const ptr = allocate(capacity)
    if (bytes.length <= capacity) memory(ptr, bytes.length).set(bytes)
    return [ptr, bytes.length]
  }
  const encoder = new TextEncoder()
  const input = write(encoder.encode(username), 256)
  const low = write(encoder.encode(start), 16)
  const high = write(encoder.encode(end), 16)
  const view = allocate(2048)
  const read = size => JSON.parse(new TextDecoder().decode(memory(view, size)))
  return {
    initial: read(wasm.submit(...input, ...low, ...high, view)),
    receive(code, body, font) {
      const png = allocate(8388608)
      const next = read(wasm.receive(...input, code, ...write(body, 524288),
        ...low, ...high, ...write(font, 262144), view, png))
      return {view: next, bytes: memory(png, next.length)}
    }
  }
}
