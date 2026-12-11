// src/utils/theme.js

// ============================================================
// ✅ Color Schemes
// ============================================================
export const COLOR_SCHEMES = {
  BLUE: "blue",
  GOLD: "gold",
  MAROON: "maroon",
};

// ✅ Theme Colors
export const THEMES = {
  blue: {
    id: "blue",
    name: "Blue",
    primary: {
      50: "#e8eaf6",
      100: "#c5cae9",
      200: "#9fa8da",
      300: "#7986cb",
      400: "#5c6bc0",
      500: "#3f51b5",
      600: "#3949ab",
      700: "#303f9f",
      800: "#283593",
      900: "#1a237e",
    },
    secondary: {
      50: "#fff8e1",
      100: "#ffecb3",
      200: "#ffe082",
      300: "#ffd54f",
      400: "#ffca28",
      500: "#ffc107",
      600: "#ffb300",
      700: "#ffa000",
      800: "#ff8f00",
      900: "#ff6f00",
    },
    solid: {
      primary: "#1a237e",
      primaryLight: "#283593",
      primaryDark: "#0d1445",
      secondary: "#ffc107",
      secondaryLight: "#ffd54f",
      secondaryDark: "#ff8f00",
    },
    text: {
      primary: "#ffffff",
      secondary: "#ffc107",
      muted: "#9fa8da",
      dark: "#1a237e",
    },
    tabBar: ["#1a237e", "#283593", "#1a237e"],
    statusBar: "dark-content",
  },
  gold: {
    id: "gold",
    name: "Gold",
    primary: {
      50: "#FEFAE8",
      100: "#FCF2C1",
      200: "#FAE68A",
      300: "#F8DA53",
      400: "#F6D02E",
      500: "#F5CC11",
      600: "#D9B30D",
      700: "#B7940A",
      800: "#8F7408",
      900: "#675205",
    },
    secondary: {
      50: "#e8eaf6",
      100: "#c5cae9",
      200: "#9fa8da",
      300: "#7986cb",
      400: "#5c6bc0",
      500: "#3f51b5",
      600: "#3949ab",
      700: "#303f9f",
      800: "#283593",
      900: "#1a237e",
    },
    solid: {
      primary: "#F5CC11",
      primaryLight: "#F8DA53",
      primaryDark: "#B7940A",
      secondary: "#1a237e",
      secondaryLight: "#283593",
      secondaryDark: "#0d1445",
    },
    text: {
      primary: "#1a1a1a", // Dark text for readability
      secondary: "#675205", // Deep dark gold/brown for emphasis
      muted: "#4a4a4a", // Dark gray for muted text
      dark: "#000000", // Black
    },
    tabBar: ["#F5CC11", "#F8DA53", "#B7940A"],
    statusBar: "dark-content",
  },
  maroon: {
    id: "maroon",
    name: "Maroon",
    primary: {
      50: "#fce4ec",
      100: "#f8bbd0",
      200: "#f48fb1",
      300: "#f06292",
      400: "#ec407a",
      500: "#e91e63",
      600: "#d81b60",
      700: "#c2185b",
      800: "#ad1457",
      900: "#880e4f",
    },
    secondary: {
      50: "#fff8e1",
      100: "#ffecb3",
      200: "#ffe082",
      300: "#ffd54f",
      400: "#ffca28",
      500: "#ffc107",
      600: "#ffb300",
      700: "#ffa000",
      800: "#ff8f00",
      900: "#ff6f00",
    },
    solid: {
      primary: "#880e4f",
      primaryLight: "#ad1457",
      primaryDark: "#4a0024",
      secondary: "#ffc107",
      secondaryLight: "#ffd54f",
      secondaryDark: "#ff8f00",
    },
    text: {
      primary: "#ffffff",
      secondary: "#ffc107",
      muted: "#f48fb1",
      dark: "#880e4f",
    },
    tabBar: ["#880e4f", "#ad1457", "#c2185b"],
    statusBar: "light-content",
  },
};

// ✅ Current Theme State
let currentThemeId = COLOR_SCHEMES.BLUE;

export const getTheme = () => {
  return THEMES[currentThemeId] || THEMES[COLOR_SCHEMES.BLUE];
};

export const setTheme = (themeId) => {
  if (THEMES[themeId]) {
    currentThemeId = themeId;
    return true;
  }
  return false;
};

export const getAvailableThemes = () => {
  return Object.keys(THEMES).map((key) => ({
    id: key,
    name: THEMES[key].name,
    colors: THEMES[key].primary,
  }));
};

// ============================================================
// ✅ Legacy Theme Exports
// ============================================================
export const COLORS = {
  primary: {
    50: "#e8eaf6",
    100: "#c5cae9",
    200: "#9fa8da",
    300: "#7986cb",
    400: "#5c6bc0",
    500: "#3f51b5",
    600: "#3949ab",
    700: "#303f9f",
    800: "#283593",
    900: "#1a237e",
  },
  secondary: {
    50: "#fff8e1",
    100: "#ffecb3",
    200: "#ffe082",
    300: "#ffd54f",
    400: "#ffca28",
    500: "#ffc107",
    600: "#ffb300",
    700: "#ffa000",
    800: "#ff8f00",
    900: "#ff6f00",
  },
  success: "#10b981",
  error: "#ef4444",
  warning: "#f59e0b",
  info: "#3b82f6",
  neutral: {
    50: "#f9fafb",
    100: "#f3f4f6",
    200: "#e5e7eb",
    300: "#d1d5db",
    400: "#9ca3af",
    500: "#6b7280",
    600: "#4b5563",
    700: "#374151",
    800: "#1f2937",
    900: "#111827",
  },
};

export const SHADOWS = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  xl: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
};

export const TYPOGRAPHY = {
  h1: "text-3xl font-bold text-gray-900",
  h2: "text-2xl font-bold text-gray-800",
  h3: "text-xl font-semibold text-gray-800",
  h4: "text-lg font-semibold text-gray-800",
  body: "text-base text-gray-600",
  bodySmall: "text-sm text-gray-500",
  caption: "text-xs text-gray-400",
  button: "text-base font-semibold text-center",
};

export const SPACING = {
  0: "p-0",
  1: "p-1",
  2: "p-2",
  3: "p-3",
  4: "p-4",
  5: "p-5",
  6: "p-6",
  8: "p-8",
};

export const BORDER_RADIUS = {
  sm: "rounded-lg",
  md: "rounded-xl",
  lg: "rounded-2xl",
  xl: "rounded-3xl",
  full: "rounded-full",
};

export const getColor = (role, shade = 600) => {
  const theme = getTheme();
  const colorMap = {
    primary: theme.primary,
    secondary: theme.secondary,
    success: { 500: COLORS.success },
    error: { 500: COLORS.error },
    warning: { 500: COLORS.warning },
  };
  return colorMap[role]?.[shade] || theme.primary[shade];
};
