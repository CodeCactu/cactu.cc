import type { Point } from "./createDragDrop"

/** A box on the screen, as `getBoundingClientRect()` gives it */
export type Box = { left: number, top: number, right: number, bottom: number }

/**
 * An element's box where its layout puts it, without its transform: an item sliding to a new place (a FLIP animation)
 * already counts as being there, so a slot measured among sliding items doesn't flicker
 */
export function measureLayoutBox( element:Element ): Box {
  const box = element.getBoundingClientRect()
  const { m41:shiftX, m42:shiftY } = new DOMMatrixReadOnly( getComputedStyle( element ).transform )

  return { left:box.left - shiftX, top:box.top - shiftY, right:box.right - shiftX, bottom:box.bottom - shiftY }
}

/**
 * Where a dragged item would go among items laid out in wrapping rows (left to right, then top to bottom), from the
 * pointer: the index of the item it goes before, or the count of items to go after all of them. A pointer above an item's
 * row goes before it; within its row, left of the item's middle goes before it
 */
export function findSlotIndex( boxes:Box[], pointer:Point ) {
  const index = boxes.findIndex( box => pointer.y < box.top || (pointer.y <= box.bottom && pointer.x < (box.left + box.right) / 2) )
  return index === -1 ? boxes.length : index
}
