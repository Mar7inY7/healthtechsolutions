import { createTheme } from "@mui/material";
import {
  BRAND,
  INK,
  LINE,
  MUTED,
  PRIMARY_COLOR,
  PRIMARY_COLOR_LIGHT,
  SECONDARY_COLOR,
  leaf,
} from "@/constants";
import { font } from "./fonts";

const SHADOW = "0 18px 40px -16px rgba(10, 61, 43, .28)";
const FOCUS = `0 0 0 3px ${BRAND[200]}`;

// Superficie "encendida": apenas mas clara arriba, con un filo de luz
const LIT = "linear-gradient(180deg, #0f8453, #0b7148)";
const LIT_SHADOW =
  "inset 0 1px 0 rgba(255, 255, 255, .24), 0 8px 18px -10px rgba(12, 122, 77, .75)";
const LIT_SHADOW_HOVER =
  "inset 0 1px 0 rgba(255, 255, 255, .34), 0 10px 26px -8px rgba(39, 174, 104, .75)";

const theme = createTheme({
  palette: {
    primary: { main: PRIMARY_COLOR, light: PRIMARY_COLOR_LIGHT, dark: BRAND[800] },
    secondary: { main: SECONDARY_COLOR },
    error: { main: "#b3261e" },
    success: { main: PRIMARY_COLOR },
    text: { primary: INK, secondary: MUTED },
    divider: LINE,
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: font.style.fontFamily,
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
  },
  breakpoints: { values: { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280 } },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: leaf(14, 4),
          minHeight: 44,
          padding: "8px 20px",
          fontSize: ".95rem",
          lineHeight: 1.2,
          transition:
            "background-color .18s, border-color .18s, transform .18s, box-shadow .18s",
          "&:active": { transform: "translateY(1px)" },
          "&.Mui-focusVisible": { boxShadow: FOCUS },
        },
        sizeSmall: { minHeight: 40, padding: "6px 16px", fontSize: ".9rem" },
        sizeLarge: { minHeight: 48, padding: "10px 24px", fontSize: "1rem" },
        // Doble clase: el reset de Tailwind deja transparentes a los botones
        containedPrimary: {
          "&.MuiButton-containedPrimary": {
            backgroundColor: PRIMARY_COLOR,
            backgroundImage: LIT,
            boxShadow: LIT_SHADOW,
            "&:hover": {
              backgroundColor: PRIMARY_COLOR,
              boxShadow: LIT_SHADOW_HOVER,
            },
          },
        },
        containedError: {
          "&.MuiButton-containedError": { backgroundColor: "#b3261e" },
        },
        contained: {
          "&.MuiButton-contained.Mui-disabled": {
            backgroundColor: "#e3e9e5",
            backgroundImage: "none",
            boxShadow: "none",
            color: "#6d7b73",
          },
        },
        outlinedPrimary: {
          borderColor: BRAND[200],
          "&:hover": { borderColor: PRIMARY_COLOR, background: BRAND[50] },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minWidth: 40, minHeight: 40, "&.Mui-focusVisible": { boxShadow: FOCUS } },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: leaf(9, 3), fontWeight: 500 },
        outlinedPrimary: { borderColor: BRAND[200], background: BRAND[50] },
      },
    },
    // El label va arriba del campo: sobre el borde, el halo de foco lo cruzaba
    MuiInputLabel: {
      styleOverrides: {
        root: {
          position: "static",
          transform: "none",
          maxWidth: "100%",
          marginBottom: 6,
          fontSize: ".9rem",
          lineHeight: 1.3,
          fontWeight: 500,
          pointerEvents: "auto",
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          background: "#fff",
          borderRadius: 10,
          transition: "box-shadow .15s",
          "& .MuiOutlinedInput-notchedOutline": {
            top: 0,
            borderColor: "#c9d5ce",
            "& legend": { display: "none" },
          },
          "&:hover:not(.Mui-error):not(.Mui-disabled) .MuiOutlinedInput-notchedOutline":
            { borderColor: BRAND[400] },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: 1 },
          "&.Mui-focused": { boxShadow: FOCUS },
          "&.Mui-focused.Mui-error": {
            boxShadow: "0 0 0 3px rgba(179, 38, 30, .18)",
          },
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: { root: { marginLeft: 2, fontSize: ".85rem" } },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: { borderRadius: 12 },
        elevation1: { boxShadow: "none", border: `1px solid ${LINE}` },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: leaf(26, 8), padding: 8, boxShadow: SHADOW },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700, color: INK } } },
    MuiDialogActions: { styleOverrides: { root: { padding: "8px 16px 12px" } } },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          "&:not(.MuiBackdrop-invisible)": { background: "rgba(10, 61, 43, .42)" },
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: 14, boxShadow: SHADOW, border: `1px solid ${LINE}` },
      },
    },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 44 } } },
    MuiAutocomplete: { styleOverrides: { option: { minHeight: 44 } } },
    MuiTableCell: {
      styleOverrides: {
        root: { padding: "14px 16px", fontSize: ".95rem", borderColor: LINE },
        head: {
          background: BRAND[50],
          color: BRAND[900],
          fontWeight: 600,
          fontSize: ".9rem",
          borderBottom: `1px solid ${BRAND[200]}`,
          borderRight: "0 !important",
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: "background-color .15s",
          ".MuiTableBody-root &:hover": { background: "#f8fbf9" },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: { root: { textTransform: "none", minWidth: 40, minHeight: 40 } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { background: INK, fontSize: ".8rem", borderRadius: 8, padding: "6px 10px" },
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12, alignItems: "center" } } },
    MuiFab: {
      styleOverrides: {
        root: {
          borderRadius: leaf(20, 6),
          textTransform: "none",
          "&.MuiFab-primary": { backgroundColor: PRIMARY_COLOR },
        },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: { borderRadius: leaf(10, 3), minWidth: 40, height: 40, fontWeight: 600 },
      },
    },
  },
});

export default theme;
