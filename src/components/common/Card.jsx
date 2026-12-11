// src/components/common/Card.jsx
import React from "react";
import { View, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SHADOWS, GRADIENTS } from "../../utils/theme";

const Card = ({
  children,
  onPress,
  variant = "white",
  className = "",
  noShadow = false,
}) => {
  const CardWrapper = onPress ? TouchableOpacity : View;
  const shadowStyle = !noShadow ? SHADOWS.md : {};

  if (variant === "gradient") {
    return (
      <CardWrapper
        className={`rounded-xl overflow-hidden ${className}`}
        onPress={onPress}
        activeOpacity={0.9}
        style={shadowStyle}
      >
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="p-4"
        >
          {children}
        </LinearGradient>
      </CardWrapper>
    );
  }

  return (
    <CardWrapper
      className={`bg-white rounded-xl ${className}`}
      onPress={onPress}
      activeOpacity={0.9}
      style={shadowStyle}
    >
      {children}
    </CardWrapper>
  );
};

export default Card;
