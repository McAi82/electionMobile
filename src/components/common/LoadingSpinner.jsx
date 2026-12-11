import React from "react";
import { View, ActivityIndicator } from "react-native";

const LoadingSpinner = () => {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#3b82f6" />
    </View>
  );
};

export default LoadingSpinner;
