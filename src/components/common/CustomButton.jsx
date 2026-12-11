// src/components/common/CustomButton.jsx
import React from "react";
import { TouchableOpacity, Text, ActivityIndicator } from "react-native";

const CustomButton = ({
  title,
  onPress,
  loading,
  disabled,
  variant = "primary",
  className = "",
}) => {
  const getBgColor = () => {
    if (disabled) return "bg-gray-400";
    if (variant === "primary")
      return "bg-gradient-to-r from-blue-800 to-indigo-700";
    if (variant === "success")
      return "bg-gradient-to-r from-green-700 to-green-600";
    if (variant === "danger") return "bg-gradient-to-r from-red-700 to-red-600";
    if (variant === "election")
      return "bg-gradient-to-r from-red-700 to-blue-800";
    return "bg-gray-600";
  };

  return (
    <TouchableOpacity
      className={`${getBgColor()} rounded-xl py-3 ${className}`}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color="white" />
      ) : (
        <Text className="text-white text-center font-semibold text-base tracking-wide">
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

export default CustomButton;
