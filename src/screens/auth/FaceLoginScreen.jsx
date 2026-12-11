// src/screens/auth/FaceLoginScreen.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Linking,
  AppState,
  Animated,
  Easing,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from "react-native";
import { Camera, useCameraPermission } from "react-native-vision-camera";
import { useNavigation, useIsFocused } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useAuth } from "../../contexts/AuthContext";
import { useFaceRecognition } from "../../hooks/useFaceRecognition";
import { getFaceCount } from "../../db/faceStore";

const COLORS = {
  bg: "#0b1120",
  accent: "#3b82f6",
  accentSoft: "rgba(59,130,246,0.16)",
  success: "#10b981",
  warn: "#f59e0b",
  danger: "#ef4444",
};

const OVAL_W = 280;
const OVAL_H = 360;

// ✅ The crop region is a bit larger than the visible oval border so
// faces whose centers sit right on the dashed line still count.
// Expressed as a fraction of the oval dimensions.
const REGION_PADDING = 1.15; // 15% larger than the oval

// ⏱ How long we try to recognize the face before showing "not recognized".
const RECOGNITION_TIMEOUT_MS = 8000;

// Memoised so status/animation re-renders never touch the native camera view.
const CameraView = React.memo(function CameraView(props) {
  return <Camera style={StyleSheet.absoluteFill} {...props} />;
});

const AnimatedPressable = ({
  style,
  onPress,
  disabled,
  children,
  scaleTo = 0.95,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v, speed, bounciness) =>
    Animated.spring(scale, {
      toValue: v,
      speed,
      bounciness,
      useNativeDriver: true,
    }).start();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => to(scaleTo, 40, 0)}
      onPressOut={() => to(1, 18, 6)}
    >
      <Animated.View
        style={[
          style,
          disabled && { opacity: 0.5 },
          { transform: [{ scale }] },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

const FaceLoginScreen = () => {
  const navigation = useNavigation();
  const { login } = useAuth();
  const { width: screenW, height: screenH } = useWindowDimensions();

  const { hasPermission, requestPermission } = useCameraPermission();
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (hasPermission) return;
    (async () => {
      const granted = await requestPermission();
      if (!granted) setPermissionDenied(true);
    })();
  }, [hasPermission, requestPermission]);

  const [noFaces, setNoFaces] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [status, setStatus] = useState("Looking for your face…");
  const [isBusy, setIsBusy] = useState(false);
  const [matched, setMatched] = useState(false);
  const [hasError, setHasError] = useState(false);

  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0); // bump to restart the 8s window
  const [isCameraActive, setIsCameraActive] = useState(false);

  const hasDispatchedRef = useRef(false);
  const timedOutRef = useRef(false);

  // ── Animations ──
  const enterAnim = useRef(new Animated.Value(0)).current;
  const breatheAnim = useRef(new Animated.Value(0)).current;
  const scanAnim = useRef(new Animated.Value(0)).current;
  const ringStateAnim = useRef(new Animated.Value(0)).current; // 0 idle, 1 scanning, 2 matched, 3 error
  const successAnim = useRef(new Animated.Value(0)).current;
  const textAnim = useRef(new Animated.Value(1)).current;

  // The camera fills the whole screen; the oval is centered inside the guide
  // area (between the top bar and the bottom card). Both are measured, so the
  // region we hand to the recognizer matches where the oval is actually drawn.
  const [rootSize, setRootSize] = useState(null);
  const [guideRect, setGuideRect] = useState(null);

  const handleRootLayout = useCallback((e) => {
    const { width, height } = e.nativeEvent.layout;
    setRootSize((prev) =>
      prev && Math.abs(prev.w - width) < 1 && Math.abs(prev.h - height) < 1
        ? prev
        : { w: width, h: height },
    );
  }, []);

  const handleGuideLayout = useCallback((e) => {
    const { y, height } = e.nativeEvent.layout;
    setGuideRect((prev) =>
      prev && Math.abs(prev.y - y) < 1 && Math.abs(prev.h - height) < 1
        ? prev
        : { y, h: height },
    );
  }, []);

  const faceRegion = useMemo(() => {
    const w0 = rootSize?.w ?? screenW;
    const h0 = rootSize?.h ?? screenH;
    const cy = guideRect ? guideRect.y + guideRect.h / 2 : h0 * 0.42;

    const halfW = (OVAL_W * REGION_PADDING) / 2;
    const halfH = (OVAL_H * REGION_PADDING) / 2;

    // Normalized 0..1 coords with top-left origin.
    const x = Math.max(0, (w0 / 2 - halfW) / w0);
    const y = Math.max(0, (cy - halfH) / h0);
    const w = Math.min(1 - x, (halfW * 2) / w0);
    const h = Math.min(1 - y, (halfH * 2) / h0);

    return { x, y, w, h };
  }, [rootSize, guideRect, screenW, screenH]);

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(breatheAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );
    breathe.start();

    const scan = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    scan.start();

    return () => {
      breathe.stop();
      scan.stop();
    };
  }, []);

  useEffect(() => {
    (async () => {
      const email = await AsyncStorage.getItem("login_email");
      const userId = await AsyncStorage.getItem("user_id");
      if (!email || !userId) {
        setNoFaces(true);
        return;
      }
      if (getFaceCount(userId) === 0) setNoFaces(true);
      else setCurrentUserId(String(userId));
    })();
  }, []);

  const handleMatched = async (result) => {
    if (hasDispatchedRef.current) return;
    hasDispatchedRef.current = true;
    setIsBusy(true);
    setHasError(false);
    setMatched(true);
    setStatus(`✓ ${result.face.name}`);

    const email = await AsyncStorage.getItem("login_email");
    const password = await AsyncStorage.getItem("login_password");
    if (!email || !password) {
      setIsBusy(false);
      setMatched(false);
      setHasError(true);
      hasDispatchedRef.current = false;
      setStatus("No stored credentials. Please sign in manually.");
      return;
    }
    const res = await login(email, password);
    if (!res.success) {
      setIsBusy(false);
      setMatched(false);
      setHasError(true);
      hasDispatchedRef.current = false;
      setStatus(res.error || "Login failed");
    }
  };

  const { device, frameOutput, isScanning } = useFaceRecognition({
    mode: "recognize",
    autoScan: true,
    minIntervalMs: 400,
    // Match only the account that is signing in, front pose only.
    currentUserId,
    matchPose: "front",
    // ✅ Only run the embedding pipeline when the face is centered
    //    inside the oval region.
    ovalBounds: faceRegion,
    // Stop scanning once the 8s window has expired.
    paused: timedOut || !currentUserId,
    onMatch: (result) => {
      // Ignore any in-flight result that lands after the timeout popup.
      if (timedOutRef.current) return;
      if (hasDispatchedRef.current) return;
      if (!result) {
        setHasError(false);
        setStatus("Looking for your face…");
        return;
      }
      handleMatched(result);
    },
    onFaceOutsideOval: () => {
      if (timedOutRef.current || hasDispatchedRef.current) return;
      setStatus("Position your face inside the oval");
    },
    onNoFaceFound: () => {
      if (timedOutRef.current) return;
      if (!hasDispatchedRef.current) {
        setStatus("Position your face inside the oval");
      }
    },
  });

  // ── Camera lifecycle + stable props ──
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(
    AppState.currentState === "active",
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) =>
      setAppActive(st === "active"),
    );
    return () => sub.remove();
  }, []);

  // ── 8-second recognition timeout ──
  const handleRetry = () => {
    timedOutRef.current = false;
    hasDispatchedRef.current = false;
    setTimedOut(false);
    setHasError(false);
    setStatus("Looking for your face…");
    setAttempt((n) => n + 1); // restarts the timer effect below
  };

  const scanReady =
    hasPermission && !!device && !noFaces && isFocused && appActive && isCameraActive;

  useEffect(() => {
    // Only count down while the camera is live and we're actually trying
    // to recognize (not already matched / signing in / timed out).
    if (!scanReady || matched || isBusy || timedOut) return;

    const timer = setTimeout(() => {
      if (hasDispatchedRef.current) return;

      timedOutRef.current = true;
      setTimedOut(true);
      setHasError(true);
      setStatus("Face not recognized");

      Alert.alert(
        "Face not recognized",
        "We couldn't recognize your face. Please try again, or go back and log in again.",
        [
          {
            text: "Go Back",
            style: "cancel",
            onPress: () => navigation.goBack(),
          },
          { text: "Try Again", onPress: handleRetry },
        ],
        { cancelable: false },
      );
    }, RECOGNITION_TIMEOUT_MS);

    return () => clearTimeout(timer);
    // `attempt` restarts the window after "Try Again".
  }, [scanReady, matched, isBusy, timedOut, attempt]);

  const cameraOutputs = useMemo(() => [frameOutput], [frameOutput]);
  // Identical to FaceRegistrationScreen so both screens capture the same
  // quality of image (same format selection, same frame rate).
  const cameraConstraints = useMemo(() => [{ fps: 10 }], []);
  const handleSessionConfigSelected = useCallback(
    () => setIsCameraActive(true),
    [],
  );

  const ringTarget = matched ? 2 : hasError ? 3 : isScanning ? 1 : 0;
  useEffect(() => {
    Animated.timing(ringStateAnim, {
      toValue: ringTarget,
      duration: 300,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [ringTarget]);

  useEffect(() => {
    textAnim.setValue(0);
    Animated.timing(textAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [status, isBusy, matched]);

  useEffect(() => {
    if (!matched) return;
    successAnim.setValue(0);
    Animated.spring(successAnim, {
      toValue: 1,
      friction: 5,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [matched]);

  // ─────────────────────────────────────────────────────────────
  // Gates
  // ─────────────────────────────────────────────────────────────
  if (!hasPermission) {
    return (
      <View style={styles.gate}>
        <View style={styles.gateIcon}>
          <Ionicons name="camera-outline" size={36} color={COLORS.accent} />
        </View>
        <Text style={styles.gateTitle}>Camera Access</Text>
        <Text style={styles.gateBody}>
          {permissionDenied
            ? "Camera permission was denied. Enable it in Settings to sign in with your face."
            : "Requesting camera permission…"}
        </Text>
        {permissionDenied && (
          <AnimatedPressable
            style={styles.gateButton}
            onPress={() => Linking.openSettings()}
          >
            <Ionicons name="settings-outline" size={16} color="#fff" />
            <Text style={styles.gateButtonText}>Open Settings</Text>
          </AnimatedPressable>
        )}
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.gate}>
        <View
          style={[styles.gateIcon, { backgroundColor: "rgba(239,68,68,0.14)" }]}
        >
          <Ionicons
            name="alert-circle-outline"
            size={36}
            color={COLORS.danger}
          />
        </View>
        <Text style={styles.gateTitle}>Camera Unavailable</Text>
        <Text style={styles.gateBody}>No camera was found on this device.</Text>
      </View>
    );
  }

  if (noFaces) {
    return (
      <View style={styles.gate}>
        <View style={styles.gateIcon}>
          <Ionicons name="person-add-outline" size={34} color={COLORS.accent} />
        </View>
        <Text style={styles.gateTitle}>No face registered</Text>
        <Text style={styles.gateBody}>
          Set up face login on this device to sign in with a glance.
        </Text>
        <AnimatedPressable
          style={styles.gateButton}
          onPress={() =>
            navigation.replace("FaceRegistration", { fromScreen: "Login" })
          }
        >
          <Ionicons name="scan-outline" size={16} color="#fff" />
          <Text style={styles.gateButtonText}>Register a Face</Text>
        </AnimatedPressable>
        <AnimatedPressable
          style={styles.gateLink}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.gateLinkText}>Go Back</Text>
        </AnimatedPressable>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // Main UI
  // ─────────────────────────────────────────────────────────────
  const ringColor = ringStateAnim.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [
      "rgba(255,255,255,0.45)",
      "rgba(59,130,246,0.95)",
      "rgba(16,185,129,0.95)",
      "rgba(239,68,68,0.95)",
    ],
  });

  const dotColor = matched
    ? COLORS.success
    : hasError
      ? COLORS.danger
      : isScanning
        ? COLORS.warn
        : COLORS.accent;

  const headline = isBusy
    ? "Signing you in…"
    : matched
      ? "Face recognized"
      : status;

  const scanTranslate = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, OVAL_H - 14],
  });

  return (
    <View style={styles.root} onLayout={handleRootLayout}>
      <CameraView
        device={device}
        isActive={isCameraActive && isFocused && appActive}
        onSessionConfigSelected={handleSessionConfigSelected}
        outputs={cameraOutputs}
        constraints={cameraConstraints}
      />

      <View pointerEvents="none" style={styles.vignette} />
      <View pointerEvents="none" style={styles.vignetteTop} />

      {/* Top bar */}
      <Animated.View
        style={[
          styles.topBar,
          {
            opacity: enterAnim,
            transform: [
              {
                translateY: enterAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-14, 0],
                }),
              },
            ],
          },
        ]}
      >
        <AnimatedPressable
          onPress={() => !isBusy && navigation.goBack()}
          style={styles.closeBtn}
          disabled={isBusy}
        >
          <Ionicons name="close" size={22} color="#fff" />
        </AnimatedPressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle}>Face Login</Text>
          <Text style={styles.topBarSubtitle}>SECURE SIGN-IN</Text>
        </View>
        <View style={styles.closeBtn} />
      </Animated.View>

      {/* Face guide */}
      <View
        pointerEvents="none"
        style={styles.guideWrap}
        onLayout={handleGuideLayout}
      >
        <Animated.View
          style={[
            styles.guideOval,
            {
              borderColor: ringColor,
              transform: [
                {
                  scale: matched
                    ? 1
                    : breatheAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.025],
                      }),
                },
              ],
            },
          ]}
        />

        {/* Scan line */}
        {!matched && !hasError && (
          <View style={styles.scanClip}>
            <Animated.View
              style={[
                styles.scanLine,
                { transform: [{ translateY: scanTranslate }] },
              ]}
            />
          </View>
        )}

        {[
          { top: -2, left: -2, rotate: "0deg" },
          { top: -2, right: -2, rotate: "90deg" },
          { bottom: -2, right: -2, rotate: "180deg" },
          { bottom: -2, left: -2, rotate: "270deg" },
        ].map((pos, i) => (
          <View
            key={i}
            style={[
              styles.cornerBracket,
              {
                top: pos.top,
                left: pos.left,
                right: pos.right,
                bottom: pos.bottom,
                transform: [{ rotate: pos.rotate }],
              },
            ]}
          />
        ))}

        {matched && (
          <Animated.View
            style={[
              styles.successBadge,
              {
                opacity: successAnim,
                transform: [
                  {
                    scale: successAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.4, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <Ionicons name="checkmark" size={44} color="#fff" />
          </Animated.View>
        )}
      </View>

      {/* Bottom card */}
      <Animated.View
        style={[
          styles.bottomCard,
          {
            opacity: enterAnim,
            transform: [
              {
                translateY: enterAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [36, 0],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.statusRow}>
          {isBusy ? (
            <ActivityIndicator size="small" color={COLORS.accent} />
          ) : (
            <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
          )}
          <Animated.Text
            style={[
              styles.statusText,
              {
                opacity: textAnim,
                transform: [
                  {
                    translateY: textAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [6, 0],
                    }),
                  },
                ],
              },
            ]}
            numberOfLines={2}
          >
            {headline}
          </Animated.Text>
        </View>
        {!isBusy && (
          <Text style={styles.helpText}>
            {hasError
              ? "Please try again, or go back and sign in manually."
              : "Keep your face inside the oval."}
          </Text>
        )}
      </Animated.View>
    </View>
  );
};

export default FaceLoginScreen;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.22)",
  },
  vignetteTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    backgroundColor: "rgba(0,0,0,0.28)",
  },

  topBar: {
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  topBarCenter: { flex: 1, alignItems: "center" },
  topBarTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  topBarSubtitle: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 10.5,
    marginTop: 3,
    letterSpacing: 1.1,
    fontWeight: "600",
  },

  guideWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  guideOval: {
    width: OVAL_W,
    height: OVAL_H,
    borderRadius: 999,
    borderWidth: 3,
    borderStyle: "dashed",
  },
  scanClip: {
    position: "absolute",
    width: OVAL_W - 24,
    height: OVAL_H,
    overflow: "hidden",
    borderRadius: 999,
  },
  scanLine: {
    width: "100%",
    height: 2,
    backgroundColor: "rgba(96,165,250,0.85)",
    shadowColor: COLORS.accent,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  cornerBracket: {
    position: "absolute",
    width: 32,
    height: 32,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: "#fff",
    borderTopLeftRadius: 12,
  },
  successBadge: {
    position: "absolute",
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.success,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 10,
  },

  bottomCard: {
    backgroundColor: "rgba(11,17,32,0.94)",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 38,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    elevation: 16,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 6,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: "#fff", fontSize: 16, fontWeight: "600", flex: 1 },
  helpText: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 12.5,
    marginTop: 4,
    lineHeight: 18,
  },

  gate: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  gateIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: COLORS.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  gateTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  gateBody: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 280,
  },
  gateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 13,
    marginTop: 22,
    minWidth: 170,
  },
  gateButtonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  gateLink: { paddingVertical: 12, paddingHorizontal: 20, marginTop: 6 },
  gateLinkText: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    fontWeight: "600",
  },
});