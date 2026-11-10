/*
  The running edition of CactuJam, until the backend serves it (REDESIGN.md, "Data the backend does not serve yet"). The
  values are stand-ins from the prototype; the real ones come from the edition's announcement on Discord and are filled in
  at release time. Times are in Polish time
*/

/** An edition of the jam: what the games were made for, when, with what, and until when they are voted on */
export type Edition = {
  number: number
  theme: string
  /** At least one of them is required */
  extraThemes: string[]
  startsAt: Date
  endsAt: Date
  assetsRule: string
  votingEndsAt: Date
}

/** The running edition: the home page's chip, the navigation's live light and the jam page show it */
export const EDITION:Edition = {
  number: 5,
  theme: `Latarnia morska`,
  extraThemes: [ `mgła`, `kot` ],
  startsAt: new Date( `2026-03-13T20:00:00+01:00` ),
  endsAt: new Date( `2026-03-16T04:00:00+01:00` ),
  assetsRule: `Własne lub na licencji pozwalającej na użycie, z informacją w grze o autorze, licencji i linku do każdego cudzego. Własne są premiowane (np. wyższą wagą ocen za oprawę audiowizualną). AI dozwolone`,
  votingEndsAt: new Date( `2026-11-15T23:59:00+01:00` ),
}
