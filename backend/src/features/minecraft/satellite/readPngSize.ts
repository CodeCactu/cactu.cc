const PNG_SIGNATURE = [ 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a ]

/** The size from a PNG's header (IHDR), null for anything that isn't a PNG */
export function readPngSize( bytes:Uint8Array ) {
  if (bytes.length < 24) return null
  if (PNG_SIGNATURE.some( (byte, i) => bytes[ i ] !== byte )) return null
  if (new TextDecoder().decode( bytes.subarray( 12, 16 ) ) !== `IHDR`) return null

  const view = new DataView( bytes.buffer, bytes.byteOffset, bytes.byteLength )
  const width = view.getUint32( 16 )
  const height = view.getUint32( 20 )
  if (!width || !height) return null

  return { width, height }
}
