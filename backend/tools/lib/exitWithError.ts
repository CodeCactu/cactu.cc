import getTrueColor from "@lib/logger/getTrueColor"

const LABEL = ` ERROR `

process.on( `uncaughtException`, error => exitWithError( error.message ) )
process.on( `unhandledRejection`, reason => exitWithError( reason instanceof Error ? reason.message : String( reason ) ) )

/** Ends a tool with a readable error instead of a stack trace: the message, then each detail (usage, hints) on its own line below it */
export default function exitWithError( message:string, ...details:string[] ): never {
  const indent = ` `.repeat( LABEL.length + 1 )

  console.error( `\n${getTrueColor( LABEL, { fg:[ 255, 255, 255 ], bg:[ 170, 30, 30 ], isBold:true } )} ${getTrueColor( message, { fg:[ 255, 90, 90 ] } )}` )
  for (const detail of details) console.error( getTrueColor( detail.replace( /^/gm, indent ), { fg:[ 150, 150, 150 ] } ) )
  console.error()

  process.exit( 1 )
}
