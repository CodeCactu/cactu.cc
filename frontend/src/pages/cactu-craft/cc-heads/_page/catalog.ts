import { translateCategory } from "./categories"

export type Head = {
  id: number
  name: string
  texture: string
  category: string
  tags: string[]
  searchText: string
  /** Undefined without the full skins index */
  hasBody?: boolean
}

export type HeadFilters = {
  query: string
  category: string
  isFullOnly: boolean
}

export type Catalog = {
  heads: Head[]
  hasFullSkins: boolean
}

/** Written by `tools/index_skins.py` */
type FullSkinsIndex = {
  prefixLength: number
  /** Cut to their first `prefixLength` characters */
  textures: string[]
}

type CatalogEntry = {
  id?: unknown
  name?: unknown
  texture?: unknown
  category?: unknown
  tags?: unknown
}

/** The one the plugin downloads too (its `heads.catalog-url` setting) */
export const CATALOG_URL = `https://raw.githubusercontent.com/TheSilentPro/heads/main/heads.json`
export const CATALOG_SOURCE = { name:`TheSilentPro/heads`, url:`https://github.com/TheSilentPro/heads` }

export const ALL_CATEGORIES = ``

const FULL_SKINS_URL = `/cactu-craft/full-skins.json`

/** The plugin accepts only hexadecimal texture hashes, so the page shows only those too */
const TEXTURE_PATTERN = /^[0-9a-f]{1,128}$/

const UNCATEGORIZED = `Miscellaneous`

export async function loadCatalog( url:string ): Promise<Catalog> {
  const [ entries, isFullSkin ] = await Promise.all([
    fetchJson<CatalogEntry[]>( url ),
    fetchJson<FullSkinsIndex>( FULL_SKINS_URL ).then( createFullSkinTest, () => null ),
  ])

  const heads = entries.flatMap( entry => {
    const { id, name, texture } = entry
    if (typeof id !== `number` || typeof name !== `string` || !name.trim() || typeof texture !== `string` || !TEXTURE_PATTERN.test( texture )) return []

    const tags = Array.isArray( entry.tags ) ? entry.tags.filter( tag => typeof tag === `string` ) : []
    const category = typeof entry.category === `string` ? entry.category : UNCATEGORIZED
    const searchText = [ name, category, translateCategory( category ), ...tags ].join( `\n` ).toLowerCase()

    return [ { id, name, texture, category, tags, searchText, hasBody:isFullSkin?.( texture ) } ]
  } )

  return { heads:heads.toSorted( (a, b) => a.id - b.id ), hasFullSkins:Boolean( isFullSkin ) }
}

/** A head searched by its exact id comes first */
export function filterHeads( heads:Head[], filters:HeadFilters ) {
  const { query, category, isFullOnly } = filters
  const normalizedQuery = query.trim().toLowerCase()
  const matchesQuery = createQueryMatcher( normalizedQuery )
  const results = heads.filter( head => (!isFullOnly || head.hasBody) && (!category || head.category === category) && matchesQuery( head ) )

  const exactId = Number( normalizedQuery.replace( /^#/, `` ) )
  const exactIndex = exactId ? results.findIndex( head => head.id === exactId ) : -1
  if (exactIndex > 0) results.unshift( ...results.splice( exactIndex, 1 ) )

  return results
}

/** The largest first, after the total under ALL_CATEGORIES */
export function countCategories( heads:Head[], isFullOnly:boolean ): [category:string, count:number][] {
  const counted = isFullOnly ? heads.filter( head => head.hasBody ) : heads
  const counts = new Map<string, number>()

  for (const head of counted) counts.set( head.category, (counts.get( head.category ) ?? 0) + 1 )

  return [ [ ALL_CATEGORIES, counted.length ], ...[ ...counts ].toSorted( (a, b) => b[ 1 ] - a[ 1 ] ) ]
}

async function fetchJson<Data>( url:string ) {
  const response = await fetch( url )
  if (!response.ok) throw new Error( `GET ${url}: HTTP ${response.status}` )

  return response.json() as Promise<Data>
}

function createFullSkinTest({ prefixLength, textures }:FullSkinsIndex) {
  const prefixes = new Set( textures )
  return (texture:string) => prefixes.has( texture.slice( 0, prefixLength ) )
}

/** Every word must match: `#123` only that id, a plain number the id or the text */
function createQueryMatcher( query:string ) {
  const words = query.split( /\s+/ ).filter( Boolean )

  const tests = words.map( word => {
    const idMatch = word.match( /^(#)?(\d+)$/ )
    if (!idMatch) return (head:Head) => head.searchText.includes( word )

    const id = Number( idMatch[ 2 ] )
    return idMatch[ 1 ] ? (head:Head) => head.id === id : (head:Head) => head.id === id || head.searchText.includes( word )
  } )

  return (head:Head) => tests.every( test => test( head ) )
}
