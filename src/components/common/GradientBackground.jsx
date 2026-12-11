// src/components/common/GradientBackground.jsx - Now with Solid Colors
import React from "react";
import { View } from "react-native";
import { useTheme } from "../../contexts/ThemeContext";

const GradientBackground = ({
  children,
  variant = "primary",
  className = "",
}) => {
  const { theme } = useTheme();

  const getBackgroundColor = () => {
    const solid = theme.solid || {};
    switch (variant) {
      case "primary":
        return solid.primary || theme.primary[800] || '#1a237e';
      case "primaryGold":
        return solid.primary || theme.primary[800] || '#1a237e';
      case "gold":
        return solid.secondary || COLORS.secondary[600] || '#ffb300';
      case "success":
        return COLORS.success || '#10b981';
      case "danger":
        return COLORS.error || '#ef4444';
      case "warning":
        return COLORS.warning || '#f59e0b';
      default:
        return solid.primary || theme.primary[800] || '#1a237e';
    }
  };

  return (
    <View 
      className={`flex-1 ${className}`}
      style={{ backgroundColor: getBackgroundColor() }}
    >
      {children}
    </View>
  );
};

export default GradientBackground;