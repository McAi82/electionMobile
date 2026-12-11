// src/contexts/ThemeContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEMES, COLOR_SCHEMES, setTheme as setGlobalTheme, getTheme as getGlobalTheme } from '../utils/theme';

const THEME_STORAGE_KEY = 'app_theme';

const ThemeContext = createContext(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState(getGlobalTheme());
  const [loading, setLoading] = useState(true);

  // ✅ Load saved theme on mount
  useEffect(() => {
    loadSavedTheme();
  }, []);

  const loadSavedTheme = async () => {
    try {
      let savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);

      // ✅ Migrate old "yellow" theme to new "gold" theme
      if (savedTheme === 'yellow') {
        savedTheme = 'gold';
        await AsyncStorage.setItem(THEME_STORAGE_KEY, 'gold');
      }

      if (savedTheme && THEMES[savedTheme]) {
        setGlobalTheme(savedTheme);
        setCurrentTheme(getGlobalTheme());
      }
    } catch (error) {
      console.warn('Failed to load theme:', error);
    } finally {
      setLoading(false);
    }
  };

  const changeTheme = async (themeId) => {
    try {
      if (THEMES[themeId]) {
        setGlobalTheme(themeId);
        setCurrentTheme(getGlobalTheme());
        await AsyncStorage.setItem(THEME_STORAGE_KEY, themeId);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to save theme:', error);
      return false;
    }
  };

  const getAvailableThemes = () => {
    return Object.keys(THEMES).map(key => ({
      id: key,
      name: THEMES[key].name,
      colors: THEMES[key].primary,
    }));
  };

  const value = {
    theme: currentTheme,
    loading,
    changeTheme,
    getAvailableThemes,
    themes: THEMES,
    colorSchemes: COLOR_SCHEMES,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};