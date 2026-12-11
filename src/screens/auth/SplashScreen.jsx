// src/screens/auth/SplashScreen.jsx
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Animated,
  Easing,
  Dimensions,
  ActivityIndicator,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { warmupModel } from "../../ml/faceEmbedding";
import { COLORS } from "../../utils/theme";
import image from "../../../assets/occlogo.png";

const { width } = Dimensions.get("window");

const SplashScreen = ({ navigation }) => {
  const [loadingComplete, setLoadingComplete] = useState(false);
  const [loadingError, setLoadingError] = useState(null);
  const [loadingStage, setLoadingStage] = useState("Initializing...");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(50)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const barWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.spring(logoTranslateY, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 800,
        delay: 400,
        useNativeDriver: true,
      }),
      Animated.timing(barWidth, {
        toValue: width * 0.6,
        duration: 1500,
        delay: 500,
        useNativeDriver: false,
      }),
    ]).start();

    let timeoutId = null;

    const navigateAfterDelay = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(logoTranslateY, {
            toValue: -50,
            duration: 500,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setLoadingComplete(true);
          navigation.replace("Login");
        });
      }, 800);
    };

    const initApp = async () => {
      try {
        setLoadingStage("Loading face model...");

        // ✅ Warmup — this now loads via file:// so it works in release.
        const result = await warmupModel();
        if (!result.success) {
          // Non-fatal: screens will retry. But log so we know.
          console.warn(
            "[Splash] model warmup failed (will retry on face screens):",
            result.error,
          );
          setLoadingError(new Error(result.error));
        } else {
          setLoadingError(null);
        }

        setLoadingStage("Ready!");
        navigateAfterDelay();
      } catch (error) {
        console.error("App initialization error:", error);
        setLoadingError(error);
        setLoadingStage("Error loading data");
        setTimeout(navigateAfterDelay, 1500);
      }
    };

    initApp();

    const safetyTimeout = setTimeout(() => {
      if (!loadingComplete) {
        console.warn("Safety timeout triggered - forcing navigation");
        navigateAfterDelay();
      }
    }, 5000);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      clearTimeout(safetyTimeout);
    };
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View
      className="flex-1 items-center justify-center"
      style={{ backgroundColor: COLORS.primary[900] || "#1a237e" }}
    >
      <View className="absolute top-20 right-10 opacity-10">
        <Ionicons name="checkbox-outline" size={120} color="white" />
      </View>
      <View className="absolute bottom-20 left-10 opacity-5">
        <Ionicons name="shield-checkmark-outline" size={150} color="white" />
      </View>

      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }, { translateY: logoTranslateY }],
        }}
        className="items-center"
      >
        <Animated.View
          style={{ transform: [{ rotate: spin }] }}
          className="w-28 h-28 rounded bg-blue-950 items-center justify-center shadow-xl overflow-hidden"
        >
          <Image source={image} className="w-full h-full" resizeMode="cover" />
        </Animated.View>

        <Animated.View
          style={{ opacity: textOpacity }}
          className="items-center mt-4"
        >
          <Text className="text-white text-2xl font-bold tracking-tight">
            Election System
          </Text>
          <View className="flex-row items-center mt-2">
            <View className="w-8 h-0.5 bg-yellow-400 rounded-full" />
            <Text className="text-yellow-400 text-sm mx-3">
              Developed 2026
            </Text>
            <View className="w-8 h-0.5 bg-yellow-400 rounded-full" />
          </View>
          <Text className="text-blue-100 text-sm mt-3 opacity-80">
            Secure • Transparent • Accessible
          </Text>
        </Animated.View>
      </Animated.View>

      <Animated.View
        className="absolute bottom-16 items-center"
        style={{ opacity: fadeAnim }}
      >
        <View className="w-48 h-1 bg-white/20 rounded-full overflow-hidden">
          <Animated.View
            className="h-full bg-yellow-400 rounded-full"
            style={{ width: barWidth }}
          />
        </View>

        <View className="mt-3 flex-row items-center">
          <ActivityIndicator size="small" color="#fbbf24" />
          <Text className="text-blue-100 text-xs ml-2">
            {loadingError ? "Loading (offline mode)..." : loadingStage}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
};

export default SplashScreen;