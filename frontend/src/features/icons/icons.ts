/** Smooth icons on a 24 px grid, drawn with round strokes like the cactu letters (Icon.svelte strokes them) */
export const ICONS = {
  home: `<path d="M4.5 11 12 4.8l7.5 6.2v7.7a1.3 1.3 0 0 1-1.3 1.3h-3.7v-5.5h-5V20H5.8a1.3 1.3 0 0 1-1.3-1.3z"/>`,
  gamepad: `<path d="M7.5 7.5h9a4.5 4.5 0 0 1 4.5 4.5v.5a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 12.5V12a4.5 4.5 0 0 1 4.5-4.5zM8 10.3v4M6 12.3h4"/><circle cx="15.3" cy="11.2" r=".6"/><circle cx="17.4" cy="13.4" r=".6"/>`,
  book: `<path d="M4 6.2c2.6-1.3 5.3-1.1 8 .9 2.7-2 5.4-2.2 8-.9v12c-2.6-1.3-5.3-1.1-8 .9-2.7-2-5.4-2.2-8-.9zM12 7.1v12"/>`,
  cube: `<path d="M12 3.6 19.5 7.6v8.8L12 20.4l-7.5-4V7.6zM4.5 7.6 12 11.7l7.5-4.1M12 11.7v8.7"/>`,
  check: `<path d="m5 12.5 4.5 4.5L19 7.5"/>`,
  close: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  previous: `<path d="M14.5 5.5 8 12l6.5 6.5"/>`,
  next: `<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>`,
  search: `<path d="M10.5 4.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l4.5 4.5"/>`,
  login: `<path d="M13.5 4.5h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-4M4.5 12h10M11 8l4 4-4 4"/>`,
  download: `<path d="M12 4.5v10.5M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>`,
  play: `<path d="M8 5.5v13l10-6.5z"/>`,
  comment: `<path d="M5.5 5.5h13a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H11l-4.5 3.5V17h-1a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z"/>`,
}

export type IconName = keyof typeof ICONS
