// src/screens/auth/ResetPasswordScreen.jsx
import React, { useState, useEffect, useRef } from "react";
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
import { useNavigation, useRoute } from "@react-navigation/native";
import { authAPI } from "../../api/auth";
import { COLORS } from "../../utils/theme";
import { FadeInUp } from "../../components/common/Animations";

const ResetPasswordScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // ✅ Static theme colors (no theme dependency)
  const PRIMARY_COLOR = "#1a237e";
  const SECONDARY_COLOR = "#ffc107";
  const TEXT_WHITE = "#ffffff";

  useEffect(() => {
    const params = route.params || {};
    if (params.token) setToken(params.token);
    if (params.email) setEmail(params.email);

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [route.params]);

  const handleResetPassword = async () => {
    if (!password || !confirmPassword) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword({
        email,
        token,
        password,
        password_confirmation: confirmPassword,
      });

      Alert.alert(
        "Success",
        "Your password has been reset successfully. Please login with your new password.",
        [{ text: "Go to Login", onPress: () => navigation.navigate("Login") }],
      );
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Failed to reset password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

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
                    name="key-outline"
                    size={40}
                    color={SECONDARY_COLOR}
                  />
                </View>
                <Text className="text-white text-2xl font-bold text-center">
                  Create New Password
                </Text>
                <Text className="text-blue-200 text-center mt-2">
                  Please enter your new password below.
                </Text>
              </View>
            </FadeInUp>

            <FadeInUp delay={100}>
              <View className="mb-4">
                <Text className="text-yellow-400 text-sm mb-2 font-semibold">
                  NEW PASSWORD
                </Text>
                <View className="flex-row items-center bg-white/15 rounded-xl px-4 border border-white/20">
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={SECONDARY_COLOR}
                  />
                  <TextInput
                    className="flex-1 py-4 ml-3 text-white text-base"
                    placeholder="Enter new password"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={20}
                      color="rgba(255,255,255,0.6)"
                    />
                  </TouchableOpacity>
                </View>
                <Text className="text-blue-300 text-xs mt-1">
                  Password must be at least 8 characters
                </Text>
              </View>
            </FadeInUp>

            <FadeInUp delay={200}>
              <View className="mb-6">
                <Text className="text-yellow-400 text-sm mb-2 font-semibold">
                  CONFIRM NEW PASSWORD
                </Text>
                <View className="flex-row items-center bg-white/15 rounded-xl px-4 border border-white/20">
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={SECONDARY_COLOR}
                  />
                  <TextInput
                    className="flex-1 py-4 ml-3 text-white text-base"
                    placeholder="Confirm new password"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <Ionicons
                      name={
                        showConfirmPassword ? "eye-off-outline" : "eye-outline"
                      }
                      size={20}
                      color="rgba(255,255,255,0.6)"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </FadeInUp>

            <FadeInUp delay={300}>
              <TouchableOpacity
                className="rounded-xl py-4 mb-4"
                style={{ backgroundColor: SECONDARY_COLOR }}
                onPress={handleResetPassword}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={PRIMARY_COLOR} />
                ) : (
                  <Text
                    className="text-center font-semibold text-base"
                    style={{ color: PRIMARY_COLOR }}
                  >
                    Reset Password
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

export default ResetPasswordScreen;
