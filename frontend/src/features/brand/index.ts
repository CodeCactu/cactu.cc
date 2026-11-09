import wordmarkUrl from "./wordmark.svg?url"
import signetUrl from "./signet.svg?no-inline" // Not inlined: the page shows it twice, so as a file it's downloaded once

/**
 * The logo in two parts, so the cactus can stay while the rest scrolls away: the wordmark with its ending and its pixel
 * sky's coloured lines (exported by project/demo/tools/export-brand.py, cropped to the whole logo's box, so the signet fits
 * its top left corner), and the vector cactus alone. Sizes are in CSS px, half the images' own, so their pixels stay whole.
 * The wordmark's box is the whole logo's; folded, the signet is `compactHeight` tall, after `foldDistance` px of scrolling
 */
export const BRAND = {
  wordmark: { src:wordmarkUrl, width:261, height:79.31 },
  signet: { src:signetUrl, width:67.2, height:78.86, compactHeight:58 },
  foldDistance: 80,
}
