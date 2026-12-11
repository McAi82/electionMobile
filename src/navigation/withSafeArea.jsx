// src/navigation/withSafeArea.jsx
import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Wraps a (non-tab) screen in a SafeAreaView so its content stays clear
 * of the Android system navigation buttons / iOS home indicator.
 *
 * - Uses SafeAreaView from react-native-safe-area-context (the RN built-in
 *   one does nothing on Android).
 * - Edges: bottom + left + right. The TOP edge is intentionally excluded
 *   because many screens already pad for the status bar themselves
 *   (e.g. paddingTop: 52); add "top" here if a screen needs it.
 * - `backgroundColor` fills the safe-area strip, so pass a color that
 *   matches the screen's own background.
 * - Create wrapped components at MODULE level (not inside render) so
 *   screens don't remount on every navigator render.
 */
const EDGES = ["bottom", "left", "right"];

export default function withSafeArea(
  Component,
  backgroundColor = "#ffffff",
  edges = EDGES,
) {
  const Wrapped = (props) => (
    <SafeAreaView style={{ flex: 1, backgroundColor }} edges={edges}>
      <Component {...props} />
    </SafeAreaView>
  );
  Wrapped.displayName = `withSafeArea(${
    Component.displayName || Component.name || "Screen"
  })`;
  return Wrapped;
}