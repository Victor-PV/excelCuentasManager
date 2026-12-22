// Dibujos de todos los iconos de la app, como trazos SVG (viewBox 24x24). Los pinta
// components/AppIcon.vue; el color lo heredan del texto (currentColor). Son propios para no
// añadir una librería de iconos.
export const icons = {
  cart: 'M3 4h2l2.5 11h10L20 7H5.7M9 18.5a1.25 1.25 0 1 0 0 2.5a1.25 1.25 0 1 0 0-2.5M16 18.5a1.25 1.25 0 1 0 0 2.5a1.25 1.25 0 1 0 0-2.5',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a8 8 0 0 0 10.5 10.5z',
  cutlery: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-1.5 0-3 2-3 5v6h3',
  bus: 'M6 4h12a2 2 0 0 1 2 2v11H4V6a2 2 0 0 1 2-2zM4 11h16M12 4v7M7 17v2.5M17 17v2.5M7.5 14h.01M16.5 14h.01',
  home: 'M3.5 11.5L12 4l8.5 7.5M6 9.5V20h12V9.5M10 20v-6h4v6',
  repeat: 'M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3',
  gamepad: 'M7.5 7h9a5 5 0 0 1 5 5v2.5a2.8 2.8 0 0 1-5 1.7L15.5 15h-7l-1 1.2a2.8 2.8 0 0 1-5-1.7V12a5 5 0 0 1 5-5zM8 9.5v3M6.5 11h3M15 11h.01M17.5 11h.01',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.5 9.7l5.9-.8z',
  plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  health: 'M9 3.5h6V9h5.5v6H15v5.5H9V15H3.5V9H9z',
  shirt: 'M8.5 4L3 7l2 4.5 2.5-1V20h9v-9.5l2.5 1L21 7l-5.5-3a3.5 3.5 0 0 1-7 0z',
  suitcase: 'M4 8h16v12H4zM9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M9 8v12M15 8v12',
  gift: 'M4 12v8h16v-8M3 8h18v4H3zM12 8v12M12 8S11 3.5 8.3 3.5a2.2 2.2 0 0 0 0 4.5zM12 8s1-4.5 3.7-4.5a2.2 2.2 0 0 1 0 4.5z',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  graduacion: 'M12 5L2 9.5l10 4.5 10-4.5zM6 11.3V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.7M22 9.5V15',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  tag: 'M4 4h7l9 9-7 7-9-9zM8.5 8.5h.01',
  plus: 'M12 5v14M5 12h14',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  check:'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 6v7.5M12 17.5h.01',
  close: 'M7 7l10 10M17 7L7 17',
  calendar:'M4 6h16v14H4zM4 10h16M8 3.5V7M16 3.5V7',
  settings: 'M4 7h8M16 7h4M4 17h4M12 17h8M14 5a2 2 0 1 0 0 4a2 2 0 1 0 0-4M10 15a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  ojo: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  ojoTachado: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M4 4l16 16',
  filter: 'M4 5h16l-6 7.5V19l-4-2v-4.5z',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  chevronDown: 'M6 9l6 6 6-6',
  ingreso: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14',
  inversion: 'M3.5 17l5.5-5.5 4 4 7.5-7.5M15 8h5.5v5.5',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4h-4',
  reloj: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4.5l3 2',
  movil: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  nube: 'M7 18.5a4.5 4.5 0 0 1-.5-9a6 6 0 0 1 11.5 1.5a3.8 3.8 0 0 1-.5 7.500M12 20v-8M8.8 15.200L12 12l3.200 3.200'
} as const

/** Nombre válido de icono: cualquiera de las claves de `icons`. */
export type IconName = keyof typeof icons
