import z from "zod"
import { getApiError } from "@fet/server"
import { logColorInfo } from "@fet/loggers/logInfo"
import logMinecraft from "../logMinecraft"
import { SCAN_KINDS, deleteScan, getScan, getScanImage, getScans, saveScan, setScanHidden, type SatelliteScan } from "./scans"
import { readPngSize } from "./readPngSize"
import type { Account } from "@fet/auth/account"
import type { AuthReqCtx } from "@fet/auth"
import "./permissions"

type ScanPath = `/api/v1/minecraft/satellite/scans/:id`

const DEFAULT_SCANS_LIMIT = 50
const MAX_SCANS_LIMIT = 200
const MAX_SCAN_IMAGE_BYTES = 64 * 1024 * 1024
/** The image with the metadata and the multipart framing */
const MAX_SCAN_BODY_BYTES = MAX_SCAN_IMAGE_BYTES + 1024 * 1024

const instantScheme = z.iso.datetime({ offset:true }).transform( value => new Date( value ).toISOString() )
const scanMetadataScheme = z.object({
  id: z.uuid(),
  kind: z.enum( SCAN_KINDS ),
  renderedAt: instantScheme,
  world: z.string().min( 1 ),
  origin: z.object({ x:z.int(), z:z.int() }),
  circles: z.array( z.object({ x:z.number(), z:z.number(), radius:z.number().positive() }) ),
})
const scansQueryScheme = z.object({
  world: z.string().min( 1 ).optional(),
  limit: z.coerce.number().int().min( 1 ).max( MAX_SCANS_LIMIT ).default( DEFAULT_SCANS_LIMIT ),
  before: instantScheme.optional(),
  beforeId: z.uuid().optional(),
})
const scanVisibilityScheme = z.object({ hidden:z.boolean() })

export async function saveScanEndpoint({ req, account }:AuthReqCtx<ScanPath>) {
  const declaredBytes = Number( req.headers.get( `content-length` ) ?? 0 )
  if (declaredBytes > MAX_SCAN_BODY_BYTES) return getApiError( `SCAN_TOO_LARGE`, 413 )

  const formData = await req.formData().catch( () => null )
  if (!formData) return getApiError( `BAD_REQUEST` )

  const metadataJson:unknown = await new Response( formData.get( `metadata` ) ).json().catch( () => null )
  const metadata = scanMetadataScheme.safeParse( metadataJson )
  if (!metadata.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( metadata.error ) )
  if (metadata.data.id !== req.params.id) return getApiError( `ID_MISMATCH` )

  const imagePart = formData.get( `image` )
  if (!(imagePart instanceof Blob)) return getApiError( `BAD_REQUEST` )
  if (imagePart.size > MAX_SCAN_IMAGE_BYTES) return getApiError( `SCAN_TOO_LARGE`, 413 )

  const image = await imagePart.bytes()
  const size = readPngSize( image )
  if (!size) return getApiError( `NOT_PNG` )

  const imageHash = new Bun.CryptoHasher( `sha256` ).update( image ).digest( `hex` )
  const saving = await saveScan( { ...metadata.data, ...size, imageHash, imageBytes:image.length }, image )
  if (saving.result === `OLDER_THAN_MONTHLY`) return getApiError( `NEWER_MONTHLY_SCAN_EXISTS`, 409 )

  const { scan } = saving
  logMinecraft( { value:account.name, color:logColorInfo }, ` saved the ${scan.kind} satellite scan of ${scan.world} (${scan.width}×${scan.height}, ${saving.result.toLowerCase()})` )

  return Response.json( createScanView( scan ), { status:saving.result === `CREATED` ? 201 : 200 } )
}

/** Newest first */
export function getScansEndpoint({ req, account }:AuthReqCtx<`/api/v1/minecraft/satellite/scans`>) {
  const query = scansQueryScheme.safeParse( Object.fromEntries( new URL( req.url ).searchParams ) )
  if (!query.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( query.error ) )

  const scans = getScans({ ...query.data, includesHidden:account.access.can( `satellite.scans.readHidden` ) })
  return Response.json( scans.map( createScanView ) )
}

export function getScanEndpoint({ req, account }:AuthReqCtx<ScanPath>) {
  const scan = getVisibleScan( req.params.id, account )
  if (!scan) return getApiError( `NOT_FOUND`, 404 )

  return Response.json( createScanView( scan ) )
}

export async function getScanImageEndpoint({ req, account }:AuthReqCtx<`${ScanPath}/image.png`>) {
  const scan = getVisibleScan( req.params.id, account )
  if (!scan) return getApiError( `NOT_FOUND`, 404 )

  // The image URL carries the image's version (`createScanView`), so the image under it never changes.
  const etag = `"${scan.imageHash}"`
  const headers = { "Content-Type":`image/png`, "Cache-Control":`private, max-age=31536000, immutable`, "ETag":etag }
  if (req.headers.get( `if-none-match` ) === etag) return new Response( null, { status:304, headers } )

  const file = getScanImage( scan )
  if (!await file.exists()) return getApiError( `IMAGE_MISSING`, 500 )

  return new Response( file, { headers } )
}

export async function updateScanVisibilityEndpoint({ req, account }:AuthReqCtx<ScanPath>) {
  const body:unknown = await req.json().catch( () => null )
  const visibility = scanVisibilityScheme.safeParse( body )
  if (!visibility.success) return getApiError( `BAD_REQUEST`, 400, z.prettifyError( visibility.error ) )

  const scan = setScanHidden( req.params.id, visibility.data.hidden )
  if (!scan) return getApiError( `NOT_FOUND`, 404 )

  logMinecraft( { value:account.name, color:logColorInfo }, ` ${scan.hidden ? `hid` : `showed`} the satellite scan ${scan.id}` )

  return Response.json( createScanView( scan ) )
}

export async function deleteScanEndpoint({ req, account }:AuthReqCtx<ScanPath>) {
  const isDeleted = await deleteScan( req.params.id )
  if (!isDeleted) return getApiError( `NOT_FOUND`, 404 )

  logMinecraft( { value:account.name, color:logColorInfo }, ` deleted the satellite scan ${req.params.id}` )

  return new Response( null, { status:204 } )
}

function getVisibleScan( id:string, account:Account ) {
  const scan = getScan( id )
  if (!scan) return null
  if (scan.hidden && !account.access.can( `satellite.scans.readHidden` )) return null

  return scan
}

function createScanView({ imageHash, imageBytes, ...scan }:SatelliteScan) {
  return { ...scan, imageUrl:`/api/v1/minecraft/satellite/scans/${scan.id}/image.png?v=${imageHash.slice( 0, 16 )}` }
}
