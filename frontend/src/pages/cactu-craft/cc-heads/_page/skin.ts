/** Minecraft draws the base layer fully opaque */
const OPAQUE_REGIONS:[left:number, top:number, right:number, bottom:number][] = [ [ 0, 0, 32, 16 ], [ 0, 16, 64, 32 ], [ 16, 48, 48, 64 ] ]

/** Minecraft copies the right limbs to the left ones in a legacy 64 × 32 skin */
const LEGACY_LIMB_COPIES:[x:number, y:number, offsetX:number, offsetY:number, width:number, height:number][] = [
  [ 4,  16, 16,  32, 4, 4  ],
  [ 8,  16, 16,  32, 4, 4  ],
  [ 0,  20, 24,  32, 4, 12 ],
  [ 4,  20, 16,  32, 4, 12 ],
  [ 8,  20, 8,   32, 4, 12 ],
  [ 12, 20, 16,  32, 4, 12 ],
  [ 44, 16, -8,  32, 4, 4  ],
  [ 48, 16, -8,  32, 4, 4  ],
  [ 40, 20, 0,   32, 4, 12 ],
  [ 44, 20, -8,  32, 4, 12 ],
  [ 48, 20, -16, 32, 4, 12 ],
  [ 52, 20, -8,  32, 4, 12 ],
]

const SKIN_CACHE_LIMIT = 600

const skinCache = new Map<string, Promise<HTMLCanvasElement>>()

/** Normalized as Minecraft draws it: 64 × 64, a legacy skin upgraded, the base layer opaque. A failed load is tried again next time */
export function loadSkin( texture:string ) {
  const cached = skinCache.get( texture )
  if (cached) return cached

  const image = new Image()
  image.crossOrigin = `anonymous`
  image.src = createTextureUrl( texture )

  const skin = image.decode().then( () => normalizeSkin( image ) )
  skin.catch( () => skinCache.delete( texture ) )

  skinCache.set( texture, skin )
  if (skinCache.size > SKIN_CACHE_LIMIT) skinCache.delete( skinCache.keys().next().value! )

  return skin
}

export function createTextureUrl( texture:string ) {
  return `https://textures.minecraft.net/texture/${texture}`
}

function normalizeSkin( image:HTMLImageElement ) {
  const canvas = document.createElement( `canvas` )
  const ctx = canvas.getContext( `2d`, { willReadFrequently:true } )!

  canvas.width = 64
  canvas.height = 64
  ctx.drawImage( image, 0, 0, 64, image.naturalHeight * 64 / image.naturalWidth )

  if (image.naturalHeight * 2 === image.naturalWidth) upgradeLegacySkin( ctx )

  for (const [ left, top, right, bottom ] of OPAQUE_REGIONS) {
    const region = ctx.getImageData( left, top, right - left, bottom - top )
    for (let i = 3;  i < region.data.length;  i += 4) region.data[ i ] = 255

    ctx.putImageData( region, left, top )
  }

  return canvas
}

function upgradeLegacySkin( ctx:CanvasRenderingContext2D ) {
  for (const [ x, y, offsetX, offsetY, width, height ] of LEGACY_LIMB_COPIES) {
    const region = ctx.getImageData( x, y, width, height )
    const mirrored = ctx.createImageData( width, height )

    for (let row = 0;  row < height;  row++) for (let column = 0;  column < width;  column++) {
      const from = (row * width + column) * 4
      const to = (row * width + width - 1 - column) * 4

      mirrored.data.set( region.data.subarray( from, from + 4 ), to )
    }

    ctx.putImageData( mirrored, x + offsetX, y + offsetY )
  }

  // Minecraft ignores a hat with no transparency
  const hat = ctx.getImageData( 32, 0, 32, 16 )
  const hasTransparency = hat.data.some( (value, i) => i % 4 === 3 && value < 128 )
  if (!hasTransparency) ctx.clearRect( 32, 0, 32, 16 )
}
