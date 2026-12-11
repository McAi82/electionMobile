// src/components/common/CustomTabBar.jsx
import React from "react";
import { View, Text, TouchableOpacity, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../contexts/ThemeContext";

const CustomTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const icons = {
    Dashboard: (focused) => (focused ? "home" : "home-outline"),
    Elections: (focused) => (focused ? "checkbox" : "checkbox-outline"),
    Timeline: (focused) => (focused ? "chatbubbles" : "chatbubbles-outline"),
    Candidates: (focused) => (focused ? "people" : "people-outline"),
    Profile: (focused) => (focused ? "person" : "person-outline"),
  };

  const labels = {
    Dashboard: "Home",
    Elections: "Vote",
    Timeline:   "Timeline", 
    Candidates: "Candidates",
    Profile: "Profile",
  };

  // Get solid background color
  const getBackgroundColor = () => {
    const solid = theme.solid || {};
    return solid.primary || theme.primary[800] || "#1a237e";
  };

  return (
    <View
      className="flex-row items-center justify-around"
      style={{
        backgroundColor: getBackgroundColor(),
        paddingBottom:
          Platform.OS === "ios" ? insets.bottom + 10 : insets.bottom + 8,
        paddingTop: 8,
        height: Platform.OS === "ios" ? 85 + insets.bottom : 65 + insets.bottom,
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = labels[route.name] || route.name;
        const isFocused = state.index === index;
        const iconName = icons[route.name]?.(isFocused) || "apps-outline";

        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const getActiveColor = () =>
          (theme.text && theme.text.secondary) || "#ffc107";
        const getInactiveColor = () =>
          (theme.text && theme.text.muted) ||
          (theme.primary && theme.primary[200]) ||
          "#9fa8da";

        const getIconColor = () => {
          if (isFocused) return getActiveColor();
          return getInactiveColor();
        };

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            className="items-center justify-center flex-1"
            activeOpacity={0.7}
          >
            <View className="items-center">
              <View
                className={`items-center justify-center ${isFocused ? "w-10 h-10 -mt-2 rounded-full bg-secondary-500/20" : ""}`}
              >
                <Ionicons
                  name={iconName}
                  size={isFocused ? 26 : 22}
                  color={getIconColor()}
                />
              </View>
              <Text
                className={`text-xs mt-1 ${isFocused ? "text-secondary-500 font-semibold" : "text-primary-200"}`}
                style={{
                  color: isFocused ? getActiveColor() : getInactiveColor(),
                }}
              >
                {label}
              </Text>
              {isFocused && (
                <View className="w-1 h-1 rounded-full bg-secondary-500 mt-0.5" />
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default CustomTabBar;
