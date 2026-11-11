import { BRAND } from "@fet/brand"

/**
 * The frame's clearance: where the frame lying on the void ends, so a hole cut beside it keeps clear of it. In px from
 * `box`'s top left: the logo in the corner and, on wide screens, the rail: its signet's column, and the navigation's
 * height and the right end of it and of the account (`rail` is null on narrow screens, where the navigation is a tab bar)
 */
export type FrameClearance = {
  brandRight: number
  brandBottom: number
  rail: null | { signetRight: number, navHeight: number, navRight: number }
}

export function measureFrameClearance( box:DOMRect ): FrameClearance {
  const findElement = (name:string) => document.querySelector<HTMLElement>( `[data-frame="${name}"]` )
  const brand = findElement( `brand` )?.getBoundingClientRect()
  const signet = findElement( `signet` )
  const nav = findElement( `nav` )
  const account = findElement( `account` )

  const brandLeft = (brand?.left ?? 0) - box.left
  const brandClearance = { brandRight:brandLeft + BRAND.wordmark.width, brandBottom:(brand?.top ?? 0) - box.top + BRAND.wordmark.height }

  if (!signet?.offsetWidth || !nav || !account) return { ...brandClearance, rail:null }

  return {
    ...brandClearance,
    rail: {
      signetRight: brandLeft + BRAND.signet.width,
      navHeight: nav.offsetHeight,
      navRight: Math.max( nav.getBoundingClientRect().right, account.getBoundingClientRect().right ) - box.left,
    },
  }
}
