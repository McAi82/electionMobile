// src/navigation/withBottomInset.jsx
import React from "react";
import { View, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Wraps a stack screen so its content stops above the Android system
 * navigation bar (3-button / gesture bar).
 *
 * - Android only: iOS behaviour is left unchanged.
 * - `backgroundColor` fills the strip behind the system bar, so pass a
 *   color that matches the screen's own background.
 * - Create wrapped components at MODULE level (not inside render) so
 *   screens don't remount on every navigator render.
 */
export default function withBottomInset(Component, backgroundColor = "#ffffff") {
  const Wrapped = (props) => {
    const insets = useSafeAreaInsets();
    return (
      <View
        style={{
          flex: 1,
          backgroundColor,
          paddingBottom: Platform.OS === "android" ? insets.bottom : 0,
        }}
      >
        <Component {...props} />
      </View>
    );
  };
  Wrapped.displayName = `withBottomInset(${
    Component.displayName || Component.name || "Screen"
  })`;
  return Wrapped;
}