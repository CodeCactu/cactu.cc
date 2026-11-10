import type { Point } from "./createDragDrop"

/** A box on the screen, as `getBoundingClientRect()` gives it */
export type Box = { left: number, top: number, right: number, bottom: number }

/**
 * Where a dragged item would go among items laid out in wrapping rows (left to right, then top to bottom), from the
 * pointer: the index of the item it goes before, or the count of items to go after all of them. A pointer above an item's
 * row goes before it; within its row, left of the item's middle goes before it
 */
export function findSlotIndex( boxes:Box[], pointer:Point ) {
  const index = boxes.findIndex( box => pointer.y < box.top || (pointer.y <= box.bottom && pointer.x < (box.left + box.right) / 2) )
  return index === -1 ? boxes.length : index
}
