export const icons: Record<string, string> = {
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
  bag: 'M8 7 6 2l6 1 6-1-2 5m-9 0h10M9 8C-1 16 3 22 12 22s13-6 3-14M8 13h8m-4-3v9m-4-3h8',
  sound: 'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l6-5v16l-6-5H3zM16 9l6 6m0-6-6 6',
  gear: 'M10 2h4l.6 2.5 2.3 1.3 2.5-.7 2 3.4-1.8 1.8v3.4l1.8 1.8-2 3.4-2.5-.7-2.3 1.3L14 22h-4l-.6-2.5-2.3-1.3-2.5.7-2-3.4 1.8-1.8v-3.4L2.6 8.5l2-3.4 2.5.7 2.3-1.3ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  peak: 'M1 19 9 5l8 14zM6 11l3 2 3-2m1 1 3-5 7 12h-6',
  cube: 'M12 1 2 6.5v11L12 23l10-5.5v-11zM2 6.5 12 12l10-5.5M12 12v11M7 4l10 5.5',
  layers: 'M1 7l11-5 11 5-11 5zM1 12l11 5 11-5M1 17l11 5 11-5',
  eye: 'M1 12Q12-1 23 12 12 25 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 1v3m0 16v3M5 4l1 2m12 0 1-2M5 20l1-2m12 0 1 2',
}
export function icon(name: string) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[name] + '"/></svg>'
}
