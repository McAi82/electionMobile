// src/components/common/Loader.jsx
import React from "react";
import { View, ActivityIndicator, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../../utils/theme";

const Loader = ({ message = "Loading...", fullScreen = true }) => {
  const Content = () => (
    <View className="items-center justify-center p-6">
      <View className="w-16 h-16 rounded-full bg-primary-100 items-center justify-center mb-4">
        <ActivityIndicator size="large" color={COLORS.primary[600]} />
      </View>
      <Text className="text-gray-500 text-center">{message}</Text>
    </View>
  );

  if (fullScreen) {
    return (
      <LinearGradient
        colors={["#ffffff", "#f8fafc"]}
        className="flex-1 items-center justify-center"
      >
        <Content />
      </LinearGradient>
    );
  }

  return <Content />;
};

export default Loader;
