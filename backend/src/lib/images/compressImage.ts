import sharp from "sharp"

type ImageFormat = { name: string, signature: { offset: number, bytes: number[] }[] }

export type CompressedImage = { bytes: Buffer, extension: `webp` | `avif` }

/** The largest image compressed, in pixels: a small file can unpack into a huge image */
const MAX_INPUT_PIXELS = 4096 * 4096

/** The quality of a lossy AVIF: about as sharp as a WebP at 85, 20–30% smaller */
const AVIF_QUALITY = 60

/** The formats taken, recognised by their bytes, never by a name or a header the sender chose (no SVG, GIF, TIFF...) */
const IMAGE_FORMATS:ImageFormat[] = [
  { name:`png`,  signature:[ { offset:0, bytes:[ 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A ] } ] },
  { name:`jpeg`, signature:[ { offset:0, bytes:[ 0xFF, 0xD8, 0xFF ] } ] },
  { name:`webp`, signature:[ { offset:0, bytes:[ 0x52, 0x49, 0x46, 0x46 ] }, { offset:8, bytes:[ 0x57, 0x45, 0x42, 0x50 ] } ] },
  { name:`avif`, signature:[ { offset:4, bytes:[ 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69 ] } ] },
]

/**
 * A PNG, JPEG, WebP or AVIF image, compressed for the web. A PNG becomes the smaller of a lossless WebP and a lossy AVIF:
 * pixel art keeps every pixel (lossless WebP is much smaller for it), a photo saved as PNG does not stay large. The others
 * become a lossy AVIF. Null when the bytes are not one of these formats, or the image is broken or too large
 */
export async function compressImage( bytes:Uint8Array ) {
  const format = detectImageFormat( bytes )
  if (!format) return null

  const image = sharp( bytes, { limitInputPixels:MAX_INPUT_PIXELS } )
  const encodeAvif = () => image.clone().avif({ quality:AVIF_QUALITY }).toBuffer().then( toCompressed( `avif` ), () => null )
  const encodeLosslessWebp = () => image.clone().webp({ lossless:true }).toBuffer().then( toCompressed( `webp` ), () => null )

  if (format !== `png`) return encodeAvif()

  const [ webp, avif ] = await Promise.all([ encodeLosslessWebp(), encodeAvif() ])
  if (!webp || !avif) return webp ?? avif

  return webp.bytes.length <= avif.bytes.length ? webp : avif
}

/**
 * A file name for an image, by its owner (a game's or user's id) and its content: the same image saved again gets the same
 * name, so its address (and the browsers' cached copy) stays; a changed one gets a new name
 */
export function createImageFileName( ownerId:number, image:CompressedImage ) {
  const contentHash = new Bun.CryptoHasher( `sha256` ).update( image.bytes ).digest( `hex` ).slice( 0, 16 )

  return `${ownerId}-${contentHash}.${image.extension}`
}

function toCompressed( extension:CompressedImage[`extension`] ) {
  return (bytes:Buffer): CompressedImage => ({ bytes, extension })
}

function detectImageFormat( bytes:Uint8Array ) {
  const format = IMAGE_FORMATS.find( ({ signature }) => signature.every( part => hasBytesAt( bytes, part.offset, part.bytes ) ) )

  return format?.name ?? null
}

function hasBytesAt( bytes:Uint8Array, offset:number, expected:number[] ) {
  return expected.every( (byte, index) => bytes[ offset + index ] === byte )
}
