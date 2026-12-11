// src/components/common/Header.jsx
import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../contexts/ThemeContext";

const Header = ({
  title,
  subtitle,
  showBack = false,
  onBack,
  showRight = false,
  rightIcon = "notifications-outline",
  onRightPress,
}) => {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const getBackgroundColor = () => {
    const solid = theme.solid || {};
    return solid.primary || theme.primary[800] || "#1a237e";
  };

  // These come from theme.js's per-theme `text` palette, so on the
  // yellow theme they resolve to dark colors instead of white/amber.
  const getTextColor = () => (theme.text && theme.text.primary) || "#ffffff";
  const getAccentColor = () =>
    (theme.text && theme.text.secondary) || "#ffc107";

  return (
    <View
      style={{
        backgroundColor: getBackgroundColor(),
        paddingTop: insets.top + 12,
        paddingBottom: 16,
        paddingHorizontal: 16,
      }}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          {showBack && (
            <TouchableOpacity onPress={onBack} className="mr-3 p-1">
              <Ionicons name="arrow-back" size={24} color={getAccentColor()} />
            </TouchableOpacity>
          )}
          <View className="flex-1">
            {subtitle && (
              <Text
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: getAccentColor() }}
              >
                {subtitle}
              </Text>
            )}
            <Text
              className="text-2xl font-bold tracking-tight"
              style={{ color: getTextColor() }}
            >
              {title}
            </Text>
          </View>
        </View>
        {showRight && (
          <TouchableOpacity onPress={onRightPress} className="p-1">
            <View className="w-10 h-10 rounded-full bg-white/20 items-center justify-center">
              <Ionicons name={rightIcon} size={22} color={getAccentColor()} />
            </View>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default Header;