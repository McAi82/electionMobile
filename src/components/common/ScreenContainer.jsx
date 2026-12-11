// src/components/common/ScreenContainer.jsx
import React from "react";
import { View, ScrollView, Platform, StatusBar } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

const ScreenContainer = ({
  children,
  scrollable = true,
  gradient = false,
  gradientColors = ["#1a237e", "#283593"],
  className = "",
}) => {
  const insets = useSafeAreaInsets();

  const Container = scrollable ? ScrollView : View;

  const content = (
    <Container
      className={`flex-1 ${className}`}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={
        scrollable
          ? {
              paddingBottom: insets.bottom + 20,
              paddingTop:
                Platform.OS === "android"
                  ? StatusBar.currentHeight + 10
                  : insets.top + 10,
            }
          : {}
      }
      style={
        !scrollable
          ? {
              paddingTop:
                Platform.OS === "android"
                  ? StatusBar.currentHeight
                  : insets.top,
              paddingBottom: insets.bottom,
            }
          : {}
      }
    >
      {children}
    </Container>
  );

  if (gradient) {
    return (
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="flex-1"
      >
        {content}
      </LinearGradient>
    );
  }

  return content;
};

export default ScreenContainer;
