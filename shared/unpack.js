import { gunzipSync } from 'three/addons/libs/fflate.module.js'

// Some mobile WebViews support WebGL 2 but don't expose the Compression Streams API.
export async function unpack(data) {
  if (typeof DecompressionStream === 'undefined') return gunzipSync(data)
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
