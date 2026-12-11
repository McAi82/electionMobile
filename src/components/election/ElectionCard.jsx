// src/components/election/ElectionCard.jsx
import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";

const ElectionCard = ({ election, onPress }) => {
  const getStatus = () => {
    const now = new Date();
    const start = new Date(election.voting_start);
    const end = new Date(election.voting_end);

    if (now < start)
      return {
        label: "UPCOMING",
        color: "#f59e0b",
        icon: "time-outline",
        bg: "bg-amber-100",
      };
    if (now > end)
      return {
        label: "ENDED",
        color: "#6b7280",
        icon: "checkmark-done-outline",
        bg: "bg-gray-100",
      };
    return {
      label: "LIVE",
      color: "#ef4444",
      icon: "radio-button-on-outline",
      bg: "bg-red-100",
    };
  };

  const status = getStatus();

  return (
    <TouchableOpacity
      className="bg-white rounded-xl mb-4 shadow-xl overflow-hidden"
      onPress={onPress}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={["#1a237e", "#283593"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        className="px-4 py-2"
      >
        <View className="flex-row justify-between items-center">
          <Text className="text-yellow-400 text-xs font-bold tracking-wider">
            {election.election_type}
          </Text>
          <View className={`${status.bg} px-2 py-0.5 rounded-full`}>
            <Text className="text-xs font-bold" style={{ color: status.color }}>
              {status.label}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <View className="p-4">
        <Text className="font-bold text-gray-800 text-lg">
          {election.title}
        </Text>
        <Text className="text-gray-500 text-sm mt-1" numberOfLines={2}>
          {election.description}
        </Text>

        <View className="flex-row items-center mt-3">
          <Icon name="calendar-outline" size={14} color="#9ca3af" />
          <Text className="text-gray-400 text-xs ml-1">
            {new Date(election.voting_start).toLocaleDateString()}
          </Text>
          <View className="w-1 h-1 bg-gray-300 rounded-full mx-2" />
          <Icon name="time-outline" size={14} color="#9ca3af" />
          <Text className="text-gray-400 text-xs ml-1">
            {new Date(election.voting_start).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        </View>

        <View className="flex-row mt-3 pt-2 border-t border-gray-100">
          <View className="flex-row items-center">
            <Icon name="people-outline" size={12} color="#9ca3af" />
            <Text className="text-gray-400 text-xs ml-1">Student Election</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default ElectionCard;
