// Escala construida a partir del verde del logo (#27AE68) y su gris carbon
const BRAND = {
  50: "#eff8f2",
  100: "#d9f0e2",
  200: "#b5e0c6",
  300: "#83cba0",
  400: "#4fbd83",
  500: "#27ae68",
  700: "#0c7a4d",
  800: "#0a5f3d",
  900: "#0a3d2b",
};

const INK = "#24302b";
const MUTED = "#5b6a63";
const LINE = "#dfe7e2";
const CANVAS = "#f3f6f4";

const PRIMARY_COLOR = BRAND[700];
const PRIMARY_COLOR_LIGHT = BRAND[100];
const SECONDARY_COLOR = INK;

// La hoja del logo: dos esquinas redondas y dos casi rectas
const leaf = (big: number, small: number) =>
  `${big}px ${small}px ${big}px ${small}px`;

export {
  BRAND,
  INK,
  MUTED,
  LINE,
  CANVAS,
  PRIMARY_COLOR,
  PRIMARY_COLOR_LIGHT,
  SECONDARY_COLOR,
  leaf,
};
