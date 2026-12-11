// src/components/election/CandidateCard.jsx
import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import Icon from "react-native-vector-icons/Ionicons";

const CandidateCard = ({ candidate, onPress }) => {
  return (
    <TouchableOpacity
      className="bg-white rounded-xl mb-3 shadow-lg border-l-4 border-yellow-500 overflow-hidden"
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View className="flex-row p-4">
        <View className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-100 to-indigo-100 items-center justify-center overflow-hidden border-2 border-yellow-400">
          {candidate.photo_url ? (
            <Image
              source={{ uri: candidate.photo_url }}
              className="w-full h-full"
            />
          ) : (
            <Icon name="person" size={32} color="#3949ab" />
          )}
        </View>
        <View className="flex-1 ml-3">
          <Text className="font-bold text-gray-800 text-base">
            {candidate.user?.first_name} {candidate.user?.last_name}
          </Text>
          <View className="flex-row items-center mt-1">
            <Icon name="medal-outline" size={14} color="#f59e0b" />
            <Text className="text-amber-600 text-sm ml-1 font-medium">
              {candidate.position?.title}
            </Text>
          </View>
          {candidate.partylist && (
            <View className="flex-row items-center mt-1">
              <Icon name="flag-outline" size={12} color="#6b7280" />
              <Text className="text-gray-500 text-xs ml-1">
                {candidate.partylist.name}
              </Text>
            </View>
          )}
          <View className="flex-row mt-2">
            <View className="bg-blue-50 rounded-full px-2 py-0.5 mr-2">
              <Text className="text-xs text-blue-700 font-medium">
                {candidate.user?.course}
              </Text>
            </View>
            <View className="bg-amber-50 rounded-full px-2 py-0.5">
              <Text className="text-xs text-amber-700 font-medium">
                Year {candidate.user?.year_level}
              </Text>
            </View>
          </View>
        </View>
        <Icon name="chevron-forward" size={20} color="#cbd5e1" />
      </View>
    </TouchableOpacity>
  );
};

export default CandidateCard;
