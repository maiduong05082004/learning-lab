export interface CraftPalette {
  surface: string;
  surfaceLow: string;
  surfaceContainer: string;
  surfaceHigh: string;
  surfaceHighest: string;
  surfaceLowest: string;
  primary: string;
  primaryContainer: string;
  primaryDim: string;
  onPrimary: string;
  secondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  successBg: string;
  successText: string;
  warningBg: string;
  warningText: string;
  codeBg: string;
  codeText: string;
  glassBg: string;
}

export const LIGHT_PALETTE: CraftPalette = {
  surface: "#fff4f4",
  surfaceLow: "#ffeced",
  surfaceContainer: "#ffe1e2",
  surfaceHigh: "#ffdadb",
  surfaceHighest: "#ffd2d4",
  surfaceLowest: "#ffffff",
  primary: "#bb0003",
  primaryContainer: "#ff7764",
  primaryDim: "#a40002",
  onPrimary: "#ffefed",
  secondary: "#53578d",
  secondaryContainer: "#ccceff",
  onSecondaryContainer: "#3e4377",
  onSurface: "#4d2126",
  onSurfaceVariant: "#824c51",
  outline: "#a1676c",
  outlineVariant: "#de9ca1",
  successBg: "#d1fae5",
  successText: "#065f46",
  warningBg: "#fef3c7",
  warningText: "#92400e",
  codeBg: "#ffeced",
  codeText: "#4d2126",
  glassBg: "rgba(255, 255, 255, 0.88)",
};

export const DARK_PALETTE: CraftPalette = {
  surface: "#0f172a",
  surfaceLow: "#1e293b",
  surfaceContainer: "#334155",
  surfaceHigh: "#334155",
  surfaceHighest: "#475569",
  surfaceLowest: "#1e293b",
  primary: "#ff7764",
  primaryContainer: "#bb0003",
  primaryDim: "#fca5a5",
  onPrimary: "#ffffff",
  secondary: "#a5b4fc",
  secondaryContainer: "#312e81",
  onSecondaryContainer: "#e0e7ff",
  onSurface: "#f8fafc",
  onSurfaceVariant: "#cbd5e1",
  outline: "#94a3b8",
  outlineVariant: "#475569",
  successBg: "#064e3b",
  successText: "#a7f3d0",
  warningBg: "#78350f",
  warningText: "#fde68a",
  codeBg: "#020617",
  codeText: "#c7d2fe",
  glassBg: "rgba(30, 41, 59, 0.92)",
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
};

export const RADII = {
  md: 18,
  lg: 24,
  xl: 34,
  full: 9999,
};

/** Soft shadow of the big content cards (study card, summary, loading and empty states). */
export const CARD_SHADOW = {
  shadowColor: "#4d2126",
  shadowOpacity: 0.06,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
};
