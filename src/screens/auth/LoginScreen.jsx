// src/screens/auth/LoginScreen.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { BlurView } from "expo-blur";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useAuth } from "../../contexts/AuthContext";
import { authAPI } from "../../api/auth";
import { getFaceCount, deletePerson } from "../../db/faceStore";
import image from "../../../assets/occlogo.png";

const LoginScreen = () => {
  const navigation = useNavigation();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [hasLocalFace, setHasLocalFace] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;

  const PRIMARY_COLOR = "#1a237e";
  const SECONDARY_COLOR = "#ffc107";

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    (async () => {
      const savedEmail = await AsyncStorage.getItem("login_email");
      const savedPassword = await AsyncStorage.getItem("login_password");
      if (savedEmail) setEmail(savedEmail);
      if (savedPassword) setPassword(savedPassword);

      const userId = await AsyncStorage.getItem("user_id");
      if (userId) {
        const count = await getFaceCount(userId);
        setHasLocalFace(count > 0);
      }
    })();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);

    try {
      await AsyncStorage.setItem("login_email", email);
      await AsyncStorage.setItem("login_password", password);

      const response = await authAPI.verifyCredentials({ email, password });
      const data = response.data || {};

      if (!data.success) {
        setLoading(false);
        Alert.alert("Error", data.message || "Invalid credentials");
        return;
      }

      const { user_id } = data;

      if (user_id) {
        await AsyncStorage.setItem("user_id", user_id.toString());
      }

      // The server is the source of truth. If it says this account has no
      // registered face (reset by an admin, user recreated, ...), throw away
      // any templates still on this phone so we don't route to Face Login.
      // Only acts on an explicit "not registered"; a missing field changes nothing.
      const serverFlag =
        data.has_face_registered ??
        data.is_face_registered ??
        data.user?.is_face_registered;
      const localBefore = user_id ? await getFaceCount(String(user_id)) : 0;
      if (__DEV__) {
        console.log(
          `[LoginRoute] user_id=${user_id} serverFlag=${JSON.stringify(serverFlag)} ` +
            `(raw keys: ${Object.keys(data).join(",")}) localFaces=${localBefore}`,
        );
      }
      if (user_id && serverFlag != null && !serverFlag) {
        if (__DEV__) {
          console.log("[LoginRoute] server says NOT registered -> clearing local faces");
        }
        try {
          deletePerson(String(user_id));
        } catch (e) {
          console.warn("Failed to clear stale local face data:", e);
        }
      }

      const localFaceCount = user_id ? await getFaceCount(String(user_id)) : 0;
      const hasLocal = localFaceCount > 0;
      setHasLocalFace(hasLocal);
      if (__DEV__) {
        console.log(
          `[LoginRoute] localFaces after reconcile=${localFaceCount} -> ` +
            (hasLocal ? "FaceLogin" : "FaceRegistration"),
        );
      }

      if (hasLocal) {
        setLoading(false);
        navigation.navigate("FaceLogin");
        return;
      }

      setLoading(false);
      navigation.navigate("FaceRegistration", {
        fromScreen: "Login",
        email,
        userId: user_id,
      });
    } catch (error) {
      setLoading(false);
      const status = error.response?.status;
      if (status === 401) {
        Alert.alert(
          "Login Failed",
          "Invalid email or password. Please try again.",
        );
      } else if (status === 403) {
        Alert.alert(
          "Access Restricted",
          error.response?.data?.message ||
          "Admins and COMELEC members cannot log in on mobile. Please use the web application.",
        );
      } else {
        Alert.alert(
          "Error",
          error.response?.data?.message ||
          "Something went wrong. Please try again.",
        );
      }
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: PRIMARY_COLOR }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>

            <Animated.View
              style={{ transform: [{ translateY: slideAnim }] }}
              className="items-center mt-12 mb-8 px-6"
            >
              <Animated.View
                style={{ transform: [{ scale: logoScale }] }}
                className="items-center"
              >
                <View className="w-24 h-24 rounded-full bg-white/20 items-center justify-center mb-4 backdrop-blur-lg overflow-hidden">
                  <View className="w-20 h-20 rounded-full bg-white items-center justify-center shadow-lg overflow-hidden">
                    <Image
                      source={image}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  </View>
                </View>
              </Animated.View>
              <Text className="text-white text-2xl font-bold tracking-tight mt-2">
                Good Day Voter!
              </Text>
              <Text className="text-blue-100 text-sm mt-2 text-center">
                Sign in to continue to the OCC Election System
              </Text>
              {hasLocalFace && (
                <View className="mt-2 bg-green-500/30 px-3 py-1 rounded-full">
                  <Text className="text-green-300 text-xs font-medium">
                    🔒 Face verification ready
                  </Text>
                </View>
              )}
            </Animated.View>

            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              }}
              className="px-6"
            >
              <BlurView
                intensity={15}
                tint="dark"
                className="rounded-2xl overflow-hidden"
              >
                <View className="bg-white/10 backdrop-blur-lg p-6 rounded-2xl">
                  <View className="mb-5">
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
                        autoCorrect={false}
                      />
                      {email !== "" && (
                        <TouchableOpacity onPress={() => setEmail("")}>
                          <Ionicons
                            name="close-circle"
                            size={18}
                            color="rgba(255,255,255,0.4)"
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  <View className="mb-7">
                    <Text className="text-yellow-400 text-sm mb-2 font-semibold">
                      PASSWORD
                    </Text>
                    <View className="flex-row items-center bg-white/15 rounded-xl px-4 border border-white/20">
                      <Ionicons
                        name="lock-closed-outline"
                        size={20}
                        color={SECONDARY_COLOR}
                      />
                      <TextInput
                        className="flex-1 py-4 ml-3 text-white text-base"
                        placeholder="Enter your password"
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                      />
                      <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                      >
                        <Ionicons
                          name={
                            showPassword ? "eye-off-outline" : "eye-outline"
                          }
                          size={20}
                          color="rgba(255,255,255,0.6)"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity
                    className="rounded-xl py-4 mb-4 shadow-lg"
                    style={{ backgroundColor: SECONDARY_COLOR }}
                    onPress={handleLogin}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color={PRIMARY_COLOR} />
                    ) : (
                      <Text
                        className="text-center font-bold text-base tracking-wide"
                        style={{ color: PRIMARY_COLOR }}
                      >
                        SIGN IN
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    className="py-2"
                    onPress={() => navigation.navigate("ForgotPassword")}
                  >
                    <Text className="text-yellow-400 text-center text-sm">
                      Forgot Password?
                    </Text>
                  </TouchableOpacity>

                  <View className="flex-row items-center my-4">
                    <View className="flex-1 h-px bg-white/20" />
                    <Text className="text-white/40 text-xs mx-3">OR</Text>
                    <View className="flex-1 h-px bg-white/20" />
                  </View>

                  <TouchableOpacity
                    className="flex-row items-center justify-center py-2"
                    onPress={() => navigation.navigate("Guide")}
                  >
                    <Ionicons
                      name="help-circle-outline"
                      size={18}
                      color={SECONDARY_COLOR}
                    />
                    <Text
                      style={{ color: SECONDARY_COLOR }}
                      className="ml-2 text-sm"
                    >
                      New to the system? Read User Guide
                    </Text>
                  </TouchableOpacity>
                </View>
              </BlurView>
            </Animated.View>

            <View className="mt-8 pb-8 px-6" />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;