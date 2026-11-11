/**
 * Calls `onResize` whenever the element's size changes: at once the first time, later only once the size has settled for
 * `delayMs` (dragging the window's edge rebuilds once, not on every frame). Returns `disconnect`, which also drops a call
 * still waiting
 */
export function observeSize( element:HTMLElement, onResize:() => void, { delayMs = 200 } = {} ) {
  let size = ``
  let timeout = 0

  const observer = new ResizeObserver( () => {
    const newSize = `${element.clientWidth}×${element.clientHeight}`
    if (newSize === size) return

    const isFirst = !size

    size = newSize
    clearTimeout( timeout )
    timeout = window.setTimeout( onResize, isFirst ? 0 : delayMs )
  } )

  observer.observe( element )

  return () => {
    observer.disconnect()
    clearTimeout( timeout )
  }
}
