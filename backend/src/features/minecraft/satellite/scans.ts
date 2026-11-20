import fs from "node:fs/promises"
import db from "@/db"

export type SatelliteScan = {
  id: string
  kind: ScanKind
  /** ISO-8601 in UTC, with milliseconds, so the texts sort like the instants */
  renderedAt: string
  world: string
  /** The block at the image's north-west corner */
  origin: BlockPosition
  width: number
  height: number
  circles: ScanCircle[]
  hidden: boolean
  /** SHA-256 of the PNG, in hex */
  imageHash: string
  imageBytes: number
}

export type BlockPosition = {
  x: number
  z: number
}

export type ScanCircle = BlockPosition & {
  /** In blocks */
  radius: number
}

export type ScanToSave = Omit<SatelliteScan, `hidden`>

export type ScanFilter = {
  world?: string
  before?: string
  /** Pages through scans rendered at the same `before` instant: those with a smaller id */
  beforeId?: string
  limit: number
  includesHidden: boolean
}

type SerializedScan = Omit<SatelliteScan, `origin` | `circles` | `hidden`> & {
  createdAt: string
  updatedAt: string
  originX: number
  originZ: number
  circlesJson: string
  hidden: 0 | 1
}

/** `monthly` scans: one per world and UTC month, the newest; `manual` ones: every one */
export const SCAN_KINDS = [ `monthly`, `manual` ] as const
export type ScanKind = typeof SCAN_KINDS[ number ]

const SCANS_PATH = `./uploads/minecraft/satellite`

db.run( `
  CREATE TABLE IF NOT EXISTS satelliteScans (
    id            TEXT PRIMARY KEY,
    createdAt     TEXT DEFAULT CURRENT_TIMESTAMP,
    updatedAt     TEXT DEFAULT CURRENT_TIMESTAMP,
    kind          TEXT NOT NULL,
    renderedAt    TEXT NOT NULL,
    world         TEXT NOT NULL,
    originX       INTEGER NOT NULL,
    originZ       INTEGER NOT NULL,
    width         INTEGER NOT NULL,
    height        INTEGER NOT NULL,
    circlesJson   TEXT NOT NULL,
    hidden        INTEGER NOT NULL DEFAULT 0,
    imageHash     TEXT NOT NULL,
    imageBytes    INTEGER NOT NULL
  ) STRICT
` )
db.run( `CREATE INDEX IF NOT EXISTS satelliteScansByTime ON satelliteScans (renderedAt DESC)` )
db.run( `CREATE INDEX IF NOT EXISTS satelliteScansByWorld ON satelliteScans (world, renderedAt DESC)` )

const getScanQuery = db.prepare( `SELECT * FROM satelliteScans WHERE id = ?` )
const getScansQuery = db.prepare( `
  SELECT * FROM satelliteScans
  WHERE ($world IS NULL OR world = $world)
    AND ($before IS NULL OR renderedAt < $before OR (renderedAt = $before AND id < $beforeId))
    AND ($includesHidden OR hidden = 0)
  ORDER BY renderedAt DESC, id DESC
  LIMIT $limit
` )
const getOtherMonthlyScansQuery = db.prepare( `
  SELECT * FROM satelliteScans
  WHERE kind = 'monthly' AND world = $world AND renderedAt >= $monthStart AND renderedAt < $monthEnd AND id != $id
` )
const insertScanQuery = db.prepare( `
  INSERT INTO satelliteScans (id, kind, renderedAt, world, originX, originZ, width, height, circlesJson, imageHash, imageBytes)
  VALUES ($id, $kind, $renderedAt, $world, $originX, $originZ, $width, $height, $circlesJson, $imageHash, $imageBytes)
  RETURNING *
` )
const updateScanQuery = db.prepare( `
  UPDATE satelliteScans SET
    updatedAt   = CURRENT_TIMESTAMP,
    kind        = $kind,
    renderedAt  = $renderedAt,
    world       = $world,
    originX     = $originX,
    originZ     = $originZ,
    width       = $width,
    height      = $height,
    circlesJson = $circlesJson,
    imageHash   = $imageHash,
    imageBytes  = $imageBytes
  WHERE id = $id
  RETURNING *
` )
const setScanHiddenQuery = db.prepare( `UPDATE satelliteScans SET hidden = $hidden, updatedAt = CURRENT_TIMESTAMP WHERE id = $id RETURNING *` )
const deleteScanQuery = db.prepare( `DELETE FROM satelliteScans WHERE id = ? RETURNING *` )

const saveScanRow = db.transaction( (scan:ScanToSave) => {
  const existingScan = getScanQuery.get( scan.id ) as SerializedScan | null
  const imageFile = createImageFileName( scan )

  const renderedAt = new Date( scan.renderedAt )
  const monthStart = new Date( Date.UTC( renderedAt.getUTCFullYear(), renderedAt.getUTCMonth() ) )
  const monthEnd = new Date( Date.UTC( renderedAt.getUTCFullYear(), renderedAt.getUTCMonth() + 1 ) )

  const otherMonthlyScans = scan.kind !== `monthly` ? [] : getOtherMonthlyScansQuery.all({
    $world: scan.world,
    $monthStart: monthStart.toISOString(),
    $monthEnd: monthEnd.toISOString(),
    $id: scan.id,
  }) as SerializedScan[]

  if (otherMonthlyScans.some( otherScan => otherScan.renderedAt > scan.renderedAt )) {
    const isImageUsed = existingScan && createImageFileName( existingScan ) === imageFile
    return { saving:{ result:`OLDER_THAN_MONTHLY` } as const, staleImageFiles:isImageUsed ? [] : [ imageFile ] }
  }

  for (const otherScan of otherMonthlyScans) deleteScanQuery.run( otherScan.id )

  const params = {
    $id: scan.id,
    $kind: scan.kind,
    $renderedAt: scan.renderedAt,
    $world: scan.world,
    $originX: scan.origin.x,
    $originZ: scan.origin.z,
    $width: scan.width,
    $height: scan.height,
    $circlesJson: JSON.stringify( scan.circles ),
    $imageHash: scan.imageHash,
    $imageBytes: scan.imageBytes,
  }

  const savedScan = (existingScan ? updateScanQuery : insertScanQuery).get( params ) as SerializedScan
  const replacedScans = existingScan ? [ existingScan, ...otherMonthlyScans ] : otherMonthlyScans

  return {
    saving: { result:existingScan ? `REPLACED` : `CREATED`, scan:parseScan( savedScan ) } as const,
    staleImageFiles: replacedScans.map( createImageFileName ).filter( file => file !== imageFile ),
  }
} )

/**
 * Creates the scan, or replaces the one with its id (keeping its `hidden`). A monthly scan also replaces the other
 * monthly scan of its world and UTC month, unless that one was rendered later: then nothing is saved
 */
export async function saveScan( scan:ScanToSave, image:Uint8Array ) {
  const imageFileName = createImageFileName( scan )
  const imageFile = Bun.file( `${SCANS_PATH}/${imageFileName}` )
  const isNewImageFile = !await imageFile.exists()
  if (isNewImageFile) await Bun.write( imageFile, image )

  try {
    const { saving, staleImageFiles } = saveScanRow( scan )
    await Promise.all( staleImageFiles.map( deleteImageFile ) )

    return saving
  } catch (error) {
    if (isNewImageFile) await deleteImageFile( imageFileName )
    throw error
  }
}

export function getScan( id:string ) {
  const scan = getScanQuery.get( id ) as SerializedScan | null
  return scan && parseScan( scan )
}

/** Newest first */
export function getScans({ world, before, beforeId, limit, includesHidden }:ScanFilter) {
  const scans = getScansQuery.all({ $world:world ?? null, $before:before ?? null, $beforeId:beforeId ?? null, $limit:limit, $includesHidden:includesHidden }) as SerializedScan[]
  return scans.map( parseScan )
}

export function getScanImage( scan:SatelliteScan ) {
  return Bun.file( `${SCANS_PATH}/${createImageFileName( scan )}` )
}

export function setScanHidden( id:string, hidden:boolean ) {
  const scan = setScanHiddenQuery.get({ $id:id, $hidden:hidden }) as SerializedScan | null
  return scan && parseScan( scan )
}

export async function deleteScan( id:string ) {
  const scan = deleteScanQuery.get( id ) as SerializedScan | null
  if (!scan) return false

  await deleteImageFile( createImageFileName( scan ) )

  return true
}

function parseScan({ createdAt, updatedAt, originX, originZ, circlesJson, hidden, ...scan }:SerializedScan) {
  return {
    ...scan,
    origin: { x:originX, z:originZ },
    circles: JSON.parse( circlesJson ),
    hidden: hidden === 1,
  }
}

function createImageFileName({ id, imageHash }:Pick<SatelliteScan, `id` | `imageHash`>) {
  return `${id}-${imageHash.slice( 0, 16 )}.png`
}

async function deleteImageFile( file:string ) {
  await fs.unlink( `${SCANS_PATH}/${file}` ).catch( () => {} )
}
