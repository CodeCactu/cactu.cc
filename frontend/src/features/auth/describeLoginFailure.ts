import { createTranslator } from "@fet/translation"
import translation from "./_translation"
import type { LoginFailure } from "./Session"

const t = createTranslator( translation )

export function describeLoginFailure( failure:LoginFailure ) {
  if (failure.code === `INVALID_LOGIN_CODE`) return t( `phrases.invalidCode` )
  if (failure.code === `TOO_MANY_ATTEMPTS`) return t( `phrases.tooManyAttempts` )
  if (failure.code === `OBSOLETE_CODE`) return t( `phrases.obsoleteCode` )
  if (failure.code === `UNREACHABLE`) return t( `phrases.unreachableLogin` )
  return t( `phrases.loginFailed` )
}
