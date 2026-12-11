// src/screens/auth/ForgotPasswordScreen.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { authAPI } from "../../api/auth";
import { COLORS } from "../../utils/theme";
import { FadeInUp, ScaleIn } from "../../components/common/Animations";

const ForgotPasswordScreen = () => {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // ✅ Static theme colors (no theme dependency)
  const PRIMARY_COLOR = "#1a237e";
  const SECONDARY_COLOR = "#ffc107";
  const TEXT_WHITE = "#ffffff";

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleSendResetLink = async () => {
    if (!email) {
      Alert.alert("Error", "Please enter your email address");
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.forgotPassword({ email });
      setSuccess(true);
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Failed to send reset link. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View className="flex-1" style={{ backgroundColor: PRIMARY_COLOR }}>
        <View className="flex-1 items-center justify-center p-6">
          <ScaleIn>
            <View className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 items-center w-full">
              <View className="w-20 h-20 rounded-full bg-green-500/20 items-center justify-center mb-6">
                <Ionicons
                  name="mail-open-outline"
                  size={40}
                  color={COLORS.success}
                />
              </View>
              <Text className="text-2xl font-bold text-white text-center">
                Check Your Email
              </Text>
              <Text className="text-blue-200 text-center mt-2">
                We've sent a password reset link to:
              </Text>
              <Text className="text-yellow-400 font-semibold text-center mt-1">
                {email}
              </Text>
              <Text className="text-blue-200 text-center mt-4 text-sm">
                Click the link in the email to reset your password. The link
                will expire in 1 hour.
              </Text>
              <TouchableOpacity
                className="rounded-xl py-3 px-6 mt-8 w-full"
                style={{ backgroundColor: SECONDARY_COLOR }}
                onPress={() => navigation.navigate("Login")}
              >
                <Text
                  className="text-center font-semibold"
                  style={{ color: PRIMARY_COLOR }}
                >
                  Back to Login
                </Text>
              </TouchableOpacity>
            </View>
          </ScaleIn>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: PRIMARY_COLOR }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <Animated.ScrollView
          contentContainerClassName="flex-grow"
          showsVerticalScrollIndicator={false}
          style={{ opacity: fadeAnim }}
        >
          {/* Header */}
          <View className="pt-5 px-4">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="p-1 self-start"
            >
              <Ionicons name="arrow-back" size={24} color={SECONDARY_COLOR} />
            </TouchableOpacity>
          </View>

          <View className="flex-1 justify-center p-6">
            <FadeInUp>
              <View className="items-center mb-8">
                <View className="w-20 h-20 rounded-full bg-yellow-500/20 items-center justify-center mb-4">
                  <Ionicons
                    name="lock-closed-outline"
                    size={40}
                    color={SECONDARY_COLOR}
                  />
                </View>
                <Text className="text-white text-2xl font-bold text-center">
                  Forgot Password?
                </Text>
                <Text  style={{ color: SECONDARY_COLOR }} className="text-blue-200 text-center mt-2">
                  Enter your email address and we'll send you a link to reset
                  your password.
                </Text>
              </View>
            </FadeInUp>

            <FadeInUp delay={100}>
              <View className="mb-6">
                <Text className="text-yellow-400 text-sm mb-2 font-semibold">
                  EMAIL ADDRESS
                </Text>
                <View className="flex-row items-center bg-white/15 rounded-xl px-4 border border-white/20">
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={SECONDARY_COLOR}
                  />
                  <TextInput
                    className="flex-1 py-4 ml-3 text-white text-base"
                    placeholder="student@occ.edu.ph"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>
            </FadeInUp>

            <FadeInUp delay={200}>
              <TouchableOpacity
                className="rounded-xl py-4 mb-4"
                style={{ backgroundColor: SECONDARY_COLOR }}
                onPress={handleSendResetLink}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={PRIMARY_COLOR} />
                ) : (
                  <Text
                    className="text-center font-semibold text-base"
                    style={{ color: PRIMARY_COLOR }}
                  >
                    Send Reset Link
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                className="py-3"
                onPress={() => navigation.navigate("Login")}
              >
                <Text className="text-yellow-400 text-center text-sm">
                  Back to Login
                </Text>
              </TouchableOpacity>
            </FadeInUp>
          </View>
        </Animated.ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default ForgotPasswordScreen;
