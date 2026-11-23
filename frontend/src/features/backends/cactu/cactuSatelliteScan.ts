import fetchCactu from "./fetchCactu"

export type CactuSatelliteScan = {
  id: string
  kind: `monthly` | `manual`
  renderedAt: string
  world: string
  width: number
  height: number
  /** The block at the image's north-west corner, pixel (0, 0) */
  origin: CactuSatellitePoint
  circles: CactuSatelliteCircle[]
  hidden: boolean
  /** A path on the backend */
  imageUrl: string
}

export type CactuSatellitePoint = {
  x: number
  z: number
}

/** A station's scanned area, in blocks */
export type CactuSatelliteCircle = {
  x: number
  z: number
  radius: number
}

export type CactuSatelliteScanQuery = {
  world?: string
  /** The last scan already listed: the list goes on with older ones */
  after?: CactuSatelliteScan
  limit?: number
}

const SCANS_URN = `/api/v1/minecraft/satellite/scans`

/** Newest first */
export function loadCactuSatelliteScans( { world, after, limit }:CactuSatelliteScanQuery = {} ) {
  const params = new URLSearchParams()

  if (world) params.set( `world`, world )
  if (after) params.set( `before`, after.renderedAt )
  if (after) params.set( `beforeId`, after.id )
  if (limit) params.set( `limit`, String( limit ) )

  return fetchCactu<CactuSatelliteScan[]>( `${SCANS_URN}?${params}`, { credentials:`include` } )
}

export function loadCactuSatelliteScan( id:string ) {
  return fetchCactu<CactuSatelliteScan>( `${SCANS_URN}/${id}`, { credentials:`include` } )
}

export function saveCactuSatelliteScanVisibility( id:string, hidden:boolean ) {
  return fetchCactu<CactuSatelliteScan>( `${SCANS_URN}/${id}`, { method:`PATCH`, credentials:`include`, body:{ hidden } } )
}

export function deleteCactuSatelliteScan( id:string ) {
  return fetchCactu<undefined>( `${SCANS_URN}/${id}`, { method:`DELETE`, credentials:`include` } )
}
