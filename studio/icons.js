const shapes = {
  link: '<path d="m9 15 6-6m-8 3-2 2a4 4 0 0 0 6 6l3-3m3-5 2-2a4 4 0 0 0-6-6l-3 3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4c0 1 .8 2 2 2h12a2 2 0 0 0 2-2v-4"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 15v4c0 1 .8 2 2 2h12a2 2 0 0 0 2-2v-4"/>',
  arrow: '<path d="M6 9l6 6 6-6"/>',
  terminal: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
  github:
    '<path fill="currentColor" stroke="none" d="M12 .8a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2.16c-3.2.69-3.87-1.35-3.87-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.18 1.77 1.18 1.03 1.76 2.7 1.25 3.35.95.1-.75.4-1.25.73-1.54-2.56-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11.03 11.03 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.64 1.59.24 2.77.12 3.06.75.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .8Z"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>',
  edit: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18m10-18v18M3 9h4m-4 6h4m10-6h4m-4 6h4M7 12h10"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4.6c0-1.3 1.1-1.9 2.2-1.3l12 7.4c1.1.6 1.1 2 0 2.6l-12 7.4C7.1 21.3 6 20.7 6 19.4Z"/>',
  pause:
    '<path fill="currentColor" stroke="none" d="M5 4.5A1.5 1.5 0 0 1 6.5 3H9a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6.5A1.5 1.5 0 0 1 5 19.5zM14 4a1 1 0 0 1 1-1h2.5A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5H15a1 1 0 0 1-1-1z"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  loop: '<path d="M4 11V9a4 4 0 0 1 4-4h12l-3-3m0 6 3-3M20 13v2a4 4 0 0 1-4 4H4l3 3m0-6-3 3"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8m-2-8V4m0 6h6"/>',
  paste:
    '<rect x="8" y="2.5" width="8" height="5" rx="1.5"/><path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M8 12h8m-8 4h6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  folder:
    '<path d="M3 17V6c0-1.3.7-2 2-2h5l2 3h7a2 2 0 0 1 2 2v1H7a2 2 0 0 0-2 1.5L3 18q0 2 2 2h13a2 2 0 0 0 2-1.5l2-7q.4-1.5-1-1.5"/>',
  image:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 18 5-5 3 3 5-6 5 5"/>',
  svg: '<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  md: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 15V9l3 3 3-3v6m6-6v6l-2-2m2 2 2-2"/>',
  key: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.2h8"/>',
  file: '<path d="M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 0v6h6"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  settings:
    '<path d="M3 7h3m4 0h11M3 17h11m4 0h3"/><circle cx="8" cy="7" r="2.3"/><circle cx="16" cy="17" r="2.3"/>',
  warning: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.1"/>',
  book: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/>',
  swap: '<path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4"/>',
}

export function icon(id) {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[id]}</svg>`
}

export function mountIcons() {
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
}
