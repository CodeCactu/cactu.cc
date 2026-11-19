import { createTranslator } from "@fet/translation"
import translation from "./_translation"

const t = createTranslator( translation )

/** The catalog's English category in the page's language; a category without a translation keeps its own name */
export function translateCategory( category:string ) {
  const [ first = ``, ...rest ] = category.split( /[^A-Za-z]+/ ).filter( Boolean )
  const key = `categories.${first.toLowerCase()}${rest.map( word => word[ 0 ]!.toUpperCase() + word.slice( 1 ).toLowerCase() ).join( `` )}`

  return t.has( key ) ? t( key ) : category
}
