// src/screens/profile/SecurityScreen.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../contexts/ThemeContext";
import { authAPI } from "../../api/auth";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp, FadeInLeft } from "../../components/common/Animations";

// ============================================================
// Password Field
// ============================================================
const PasswordField = ({
  label,
  value,
  onChangeText,
  placeholder,
  visible,
  onToggleVisible,
  hint,
}) => {
  const { theme } = useTheme();
  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  return (
    <View className="mb-4">
      <Text className="text-gray-700 mb-2 font-medium">{label}</Text>

      <View className="flex-row items-center border border-gray-200 rounded-xl px-4 bg-white">
        <Ionicons
          name="lock-closed-outline"
          size={20}
          color={COLORS.neutral[400]}
        />

        <TextInput
          style={{
            flex: 1,
            paddingVertical: 12,
            paddingHorizontal: 8,
            fontSize: 16,
            color: "#111827",
          }}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          passwordRules=""
          autoCapitalize="none"
          autoCorrect={false}
          selectionColor={getPrimaryColor()}
          underlineColorAndroid="transparent"
          cursorColor={getPrimaryColor()}
          importantForAutofill="no"
          autoComplete="off"
          textContentType="none"
        />

        <TouchableOpacity
          onPress={onToggleVisible}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={20}
            color={COLORS.neutral[500]}
          />
        </TouchableOpacity>
      </View>

      {hint ? (
        <Text className="text-xs text-gray-400 mt-1">{hint}</Text>
      ) : null}
    </View>
  );
};

// ============================================================
// Main
// ============================================================
const SecurityScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";
  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "New passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      await authAPI.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      Alert.alert("Success", "Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to change password",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Animated.ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
      style={{ opacity: fadeAnim }}
      keyboardShouldPersistTaps="handled"
    >
      <View
        className="pt-5 pb-6 px-4"
        style={{ backgroundColor: getPrimaryColor() }}
      >
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="p-1 mr-3"
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={getSecondaryTextColor()}
            />
          </TouchableOpacity>
          <View>
            <Text
              className="text-xs font-semibold tracking-wider uppercase"
              style={{ color: getSecondaryTextColor() }}
            >
              Account Protection
            </Text>
            <Text
              className="text-2xl font-bold tracking-tight"
              style={{ color: getPrimaryTextColor() }}
            >
              Security
            </Text>
          </View>
        </View>
      </View>

      <View className="p-4">
        <FadeInUp>
          <View className="bg-white rounded-xl p-6" style={SHADOWS.lg}>
            <View className="items-center mb-6">
              <View className="w-16 h-16 rounded-full bg-primary-100 items-center justify-center mb-3">
                <Ionicons
                  name="key-outline"
                  size={32}
                  color={getPrimaryColor()}
                />
              </View>
              <Text className="text-xl font-bold text-gray-800">
                Change Password
              </Text>
              <Text className="text-gray-500 text-center mt-1 text-sm">
                Update your password to keep your account secure
              </Text>
            </View>

            <FadeInLeft delay={100}>
              <PasswordField
                label="Current Password"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                visible={showCurrent}
                onToggleVisible={() => setShowCurrent((v) => !v)}
              />
            </FadeInLeft>

            <FadeInLeft delay={200}>
              <PasswordField
                label="New Password"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter new password"
                visible={showNew}
                onToggleVisible={() => setShowNew((v) => !v)}
                hint="Password must be at least 8 characters"
              />
            </FadeInLeft>

            <FadeInLeft delay={300}>
              <PasswordField
                label="Confirm New Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm new password"
                visible={showConfirm}
                onToggleVisible={() => setShowConfirm((v) => !v)}
              />
            </FadeInLeft>

            <FadeInLeft delay={400}>
              <View className="bg-primary-50 rounded-xl p-4 mb-6">
                <Text className="font-semibold text-primary-800 mb-2">
                  Password Guidelines:
                </Text>
                <Text className="text-primary-700 text-sm">
                  • Use at least 8 characters
                </Text>
                <Text className="text-primary-700 text-sm">
                  • Include uppercase and lowercase letters
                </Text>
                <Text className="text-primary-700 text-sm">
                  • Include numbers and special characters
                </Text>
                <Text className="text-primary-700 text-sm">
                  • Avoid common words or personal information
                </Text>
              </View>
            </FadeInLeft>

            <FadeInUp delay={500}>
              <TouchableOpacity
                className={`rounded-xl py-4 ${loading ? "bg-gray-400" : "bg-primary-600"
                  }`}
                style={{
                  backgroundColor: loading
                    ? COLORS.neutral[400]
                    : getPrimaryColor(),
                }}
                onPress={handleChangePassword}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text
                    className="text-white text-center font-semibold text-base"
                    style={{ color: getPrimaryTextColor() }}
                  >
                    Update Password
                  </Text>
                )}
              </TouchableOpacity>
            </FadeInUp>
          </View>
        </FadeInUp>
      </View>
    </Animated.ScrollView>
  );
};

export default SecurityScreen;