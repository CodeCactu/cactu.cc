type Attempts = { count: number, windowEndsAt: number }

const MAX_FAILED_ATTEMPTS = 10
const WINDOW_MS = 10 * 60 * 1000

const failedAttempts = new Map<string, Attempts>()

export function hasTooManyFailedAttempts( clientAddress:string ) {
  const attempts = failedAttempts.get( clientAddress )
  if (!attempts || attempts.windowEndsAt <= Date.now()) return false

  return attempts.count >= MAX_FAILED_ATTEMPTS
}

export function countFailedAttempt( clientAddress:string ) {
  const attempts = failedAttempts.get( clientAddress )

  if (!attempts || attempts.windowEndsAt <= Date.now()) failedAttempts.set( clientAddress, { count:1, windowEndsAt:Date.now() + WINDOW_MS } )
  else attempts.count++
}

function deleteEndedWindows() {
  const now = Date.now()

  for (const [ clientAddress, attempts ] of failedAttempts) {
    if (attempts.windowEndsAt <= now) failedAttempts.delete( clientAddress )
  }
}

setInterval( deleteEndedWindows, WINDOW_MS )
