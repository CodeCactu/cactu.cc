/** A small seeded random generator (0 to 1), so a shape or a scene looks the same on every visit */
export function seeded( seed:number ) {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = Math.imul( state ^ (state >>> 15), 1 | state )
    value ^= value + Math.imul( value ^ (value >>> 7), 61 | value )

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/** A shuffled copy of the list (Fisher–Yates) */
export function shuffle<Item>( list:readonly Item[], random = Math.random ) {
  const copy = [ ...list ]

  for (let index = copy.length - 1;  index > 0;  index--) {
    const other = Math.floor( random() * (index + 1) )
    const item = copy[ index ]!

    copy[ index ] = copy[ other ]!
    copy[ other ] = item
  }

  return copy
}
