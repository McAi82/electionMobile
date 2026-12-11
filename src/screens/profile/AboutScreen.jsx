// src/screens/profile/AboutScreen.jsx
import React, { useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  Linking,
  TouchableOpacity,
  Animated,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp, FadeInLeft } from "../../components/common/Animations";
import image from "../../../assets/occlogo.png";

const AboutScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const appVersion = "1.0.0";
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || '#1a237e';
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const features = [
    "Secure and transparent voting system",
    "Real-time election results",
    "Face recognition verification",
    "Mobile and web accessibility",
    "Automated vote counting",
    "Candidate profiling and comparison",
  ];

  const developers = [
    {
      name: "Mc Yor Labial",
      role: "Programmer",
      icon: "server-outline",
    },
  ];

  return (
    <Animated.ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
      style={{ opacity: fadeAnim }}
    >
      <View
        className="pt-5 pb-8 items-center"
        style={{ backgroundColor: getPrimaryColor() }}
      >
        <View className="flex-row items-center w-full px-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="p-1"
          >
            <Ionicons name="arrow-back" size={24} color={getSecondaryTextColor()} />
          </TouchableOpacity>
          <Text className="text-xl font-bold flex-1 text-center"
            style={{ color: getPrimaryTextColor() }}
          >
            About
          </Text>
          <View className="w-8" />
        </View>

        <View className="w-24 h-24 rounded bg-blue-800 items-center justify-center shadow-lg overflow-hidden mt-4">
          <Image source={image} className="w-full h-full" resizeMode="cover" />
        </View>
        <Text className="text-2xl font-bold mt-4"
          style={{ color: getPrimaryTextColor() }}
        >
          OCC Election System
        </Text>
        <Text className="text-sm mt-1"
          style={{ color: getPrimaryTextColor() }}
        >
          Version {appVersion}
        </Text>
      </View>

      <View className="p-4">
        <FadeInUp>
          <View className="bg-white rounded-xl p-6 mb-4" style={SHADOWS.md}>
            <Text className="text-gray-700 text-center leading-6">
              The OCC Election System is a secure, transparent, and accessible
              voting platform designed for Opol Community College student
              government elections.
            </Text>
          </View>
        </FadeInUp>

        <FadeInUp delay={100}>
          <View className="bg-white rounded-xl p-6 mb-4" style={SHADOWS.md}>
            <View className="flex-row items-center mb-4">
              <View className="w-8 h-8 rounded-full bg-primary-100 items-center justify-center mr-2">
                <Ionicons
                  name="rocket-outline"
                  size={16}
                />
              </View>
              <Text className="text-lg font-bold text-gray-800">
                Key Features
              </Text>
            </View>
            {features.map((feature, index) => (
              <View key={index} className="flex-row items-center mb-2">
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={COLORS.success}
                />
                <Text className="text-gray-700 ml-2 text-sm">{feature}</Text>
              </View>
            ))}
          </View>
        </FadeInUp>

        <FadeInUp delay={200}>
          <View className="bg-white rounded-xl p-6 mb-4" style={SHADOWS.md}>
            <View className="flex-row items-center mb-4">
              <View className="w-8 h-8 rounded-full bg-primary-100 items-center justify-center mr-2">
                <Ionicons
                  name="people-outline"
                  size={16}
                />
              </View>
              <Text className="text-lg font-bold text-gray-800">Developer</Text>
            </View>
            {developers.map((dev, index) => (
              <FadeInLeft key={index} delay={index * 50}>
                <View className="flex-row items-center mb-3">
                  <View className="w-10 h-10 rounded-full bg-primary-100 items-center justify-center">
                    <Ionicons
                      name={dev.icon}
                      size={18}
                    />
                  </View>
                  <View className="ml-3">
                    <Text className="font-semibold text-gray-800">
                      {dev.name}
                    </Text>
                    <Text className="text-gray-500 text-xs">{dev.role}</Text>
                  </View>
                </View>
              </FadeInLeft>
            ))}
          </View>
        </FadeInUp>

        <FadeInUp delay={300}>
          <View className="bg-white rounded-xl p-6 mb-4" style={SHADOWS.md}>
            <View className="flex-row items-center mb-4">
              <View className="w-8 h-8 rounded-full bg-primary-100 items-center justify-center mr-2">
                <Ionicons
                  name="call-outline"
                  size={16}
                />
              </View>
              <Text className="text-lg font-bold text-gray-800">
                Contact Us
              </Text>
            </View>
            <TouchableOpacity
              className="flex-row items-center mb-3"
              onPress={() => Linking.openURL("mailto:admin@occ.edu.ph")}
            >
              <Ionicons
                name="mail-outline"
                size={20}
              />
              <Text className="text-gray-700 ml-3">admin@occ.edu.ph</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => Linking.openURL("tel:+63881234567")}
            >
              <Ionicons
                name="call-outline"
                size={20}
              />
              <Text className="text-gray-700 ml-3">(088) 123-4567</Text>
            </TouchableOpacity>
          </View>
        </FadeInUp>

        <FadeInUp delay={400}>
          <View className="pb-8 items-center">
            <Text className="text-gray-400 text-xs text-center">
              © 2026 Opol Community College. All rights reserved.
            </Text>
          </View>
        </FadeInUp>
      </View>
    </Animated.ScrollView>
  );
};

export default AboutScreen;