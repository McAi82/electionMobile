// 6. Add Vote Receipt Card Component
// src/components/voting/VoteReceiptCard.jsx
import React from "react";
import { View, Text, TouchableOpacity, Share } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

const VoteReceiptCard = ({
  receiptCode,
  electionTitle,
  timestamp,
  onClose,
}) => {
  const handleShare = async () => {
    try {
      await Share.share({
        message: `OCC Election Receipt\nElection: ${electionTitle}\nReceipt Code: ${receiptCode}\nTime: ${new Date(timestamp).toLocaleString()}\n\nYour vote has been recorded securely.`,
        title: "Vote Receipt",
      });
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  const handlePrint = async () => {
    const html = `
      <html>
        <head><title>Vote Receipt</title></head>
        <body style="font-family: Arial; padding: 20px;">
          <h1 style="color: #1a237e;">OCC Election System</h1>
          <h2>Vote Receipt</h2>
          <p><strong>Election:</strong> ${electionTitle}</p>
          <p><strong>Receipt Code:</strong> ${receiptCode}</p>
          <p><strong>Date:</strong> ${new Date(timestamp).toLocaleString()}</p>
          <p>Your vote has been recorded securely and anonymously.</p>
        </body>
      </html>
    `;
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  };

  return (
    <View className="bg-white rounded-2xl p-6 shadow-xl">
      <View className="items-center mb-4">
        <View className="w-16 h-16 bg-green-100 rounded-full items-center justify-center">
          <Ionicons name="checkmark-circle" size={40} color="#10b981" />
        </View>
        <Text className="text-2xl font-bold text-gray-800 mt-3">
          Vote Cast!
        </Text>
        <Text className="text-gray-500 text-center mt-1">
          Your vote has been recorded successfully
        </Text>
      </View>

      <View className="bg-gray-50 rounded-xl p-4 mb-4">
        <Text className="text-xs text-gray-500 text-center">Receipt Code</Text>
        <Text className="text-lg font-mono font-bold text-center text-gray-800 mt-1">
          {receiptCode}
        </Text>
        <Text className="text-xs text-gray-400 text-center mt-2">
          {new Date(timestamp).toLocaleString()}
        </Text>
      </View>

      <View className="flex-row space-x-3">
        <TouchableOpacity
          className="flex-1 bg-blue-600 rounded-xl py-3 flex-row items-center justify-center"
          onPress={handleShare}
        >
          <Ionicons name="share-outline" size={20} color="white" />
          <Text className="text-white ml-2 font-semibold">Share</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 bg-gray-600 rounded-xl py-3 flex-row items-center justify-center"
          onPress={handlePrint}
        >
          <Ionicons name="print-outline" size={20} color="white" />
          <Text className="text-white ml-2 font-semibold">Save PDF</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={onClose} className="mt-4">
        <Text className="text-gray-500 text-center">Close</Text>
      </TouchableOpacity>
    </View>
  );
};

export default VoteReceiptCard;
