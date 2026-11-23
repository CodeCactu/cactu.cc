/** The text's paragraphs: its parts between blank lines, trimmed (the indentation and line breaks around them dropped) */
export function splitParagraphs( text:string ) {
  return text.split( /\n\s*\n/ ).map( paragraph => paragraph.trim() ).filter( Boolean )
}
