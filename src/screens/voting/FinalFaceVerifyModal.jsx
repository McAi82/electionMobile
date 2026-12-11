// src/screens/voting/FinalFaceVerifyModal.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  AppState,
  ActivityIndicator,
  Animated,
  Easing,
} from "react-native";
import { Camera, useCameraPermission } from "react-native-vision-camera";
import { useIsFocused } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../contexts/AuthContext";
import { useFaceRecognition } from "../../hooks/useFaceRecognition";
import { DEFAULT_MATCH_THRESHOLD } from "../../db/faceStore";

const COLORS = {
  bg: "#0b1120",
  accent: "#3b82f6",
  success: "#10b981",
  danger: "#ef4444",
};

const OVAL_W = 260;
const OVAL_H = 340;

const FinalFaceVerifyModal = ({
  visible,
  onClose,
  onVerified,
  submitting = false,
  submitError = null,
}) => {
  const { user } = useAuth();
  const { hasPermission, requestPermission } = useCameraPermission();
  const isFocused = useIsFocused();

  const [permissionDenied, setPermissionDenied] = useState(false);
  const [status, setStatus] = useState("Center your face in the oval");
  const [verified, setVerified] = useState(false);
  const [verificationError, setVerificationError] = useState(null);
  const [appActive, setAppActive] = useState(
    AppState.currentState === "active",
  );

  const cameraRef = useRef(null);
  const hasDispatchedRef = useRef(false);
  const mountedRef = useRef(true);

  // Animations
  const enterAnim = useRef(new Animated.Value(0)).current;
  const breatheAnim = useRef(new Animated.Value(0)).current;
  const successAnim = useRef(new Animated.Value(0)).current;
  const textAnim = useRef(new Animated.Value(1)).current;

  // ---- Reset when modal opens/closes -----------------------------
  useEffect(() => {
    if (!visible) {
      hasDispatchedRef.current = false;
      setVerified(false);
      setStatus("Center your face in the oval");
      setVerificationError(null);
      return;
    }

    hasDispatchedRef.current = false;
    setVerified(false);
    setStatus("Center your face in the oval");
    setVerificationError(null);

    enterAnim.setValue(0);
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible]);

  // ---- Mounted guard ---------------------------------------------
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ---- Permission request ----------------------------------------
  useEffect(() => {
    if (!visible) return;
    if (hasPermission) return;
    (async () => {
      const granted = await requestPermission();
      if (!granted) setPermissionDenied(true);
    })();
  }, [visible, hasPermission, requestPermission]);

  // ---- Breathe loop on the oval ----------------------------------
  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breatheAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible]);

  // ---- AppState tracking -----------------------------------------
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) =>
      setAppActive(st === "active"),
    );
    return () => sub.remove();
  }, []);

  // ---- Cross-fade status text ------------------------------------
  useEffect(() => {
    textAnim.setValue(0);
    Animated.timing(textAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [status, verified]);

  // ---- Success badge pop -----------------------------------------
  useEffect(() => {
    if (!verified) return;
    successAnim.setValue(0);
    Animated.spring(successAnim, {
      toValue: 1,
      friction: 5,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [verified]);

  // ---- Face recognition ------------------------------------------
  const { device, frameOutput, isScanning } = useFaceRecognition({
    mode: "recognize",
    autoScan: visible && !verified && !submitting,
    minIntervalMs: 500,
    threshold: DEFAULT_MATCH_THRESHOLD,
    currentUserId: user?.user_id,
    paused: !visible || submitting,
    onMatch: (result) => {
      if (hasDispatchedRef.current) return;
      if (result) {
        hasDispatchedRef.current = true;
        if (mountedRef.current) {
          setStatus(`✓ ${result.face.name}`);
          setVerified(true);
        }
        setTimeout(() => {
          if (mountedRef.current) onVerified?.();
        }, 750);
      }
    },
    onNoFaceFound: () => {
      if (hasDispatchedRef.current) return;
      if (mountedRef.current) {
        setStatus("Position your face inside the oval");
      }
    },
  });

  const cameraOutputs = useMemo(() => [frameOutput], [frameOutput]);
  const cameraConstraints = useMemo(
    () => [{ resolutionBias: frameOutput }, { fps: 24 }],
    [frameOutput],
  );

  // ---- React to submitError from parent --------------------------
  useEffect(() => {
    if (submitError) {
      setVerificationError(submitError);
      setVerified(false);
      hasDispatchedRef.current = false;
    }
  }, [submitError]);

  if (!visible) return null;

  // ---- Permission gates ------------------------------------------
  if (!hasPermission) {
    return (
      <View style={styles.gate}>
        <View style={styles.gateIcon}>
          <Ionicons name="camera-outline" size={36} color={COLORS.accent} />
        </View>
        <Text style={styles.gateTitle}>Camera Access</Text>
        <Text style={styles.gateBody}>
          {permissionDenied
            ? "Camera permission was denied. Enable it in Settings to verify your identity."
            : "Requesting camera permission…"}
        </Text>
        <Pressable
          onPress={onClose}
          style={[styles.gateButton, { backgroundColor: "#374151" }]}
        >
          <Ionicons name="close-outline" size={16} color="#fff" />
          <Text style={styles.gateButtonText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.gate}>
        <View
          style={[
            styles.gateIcon,
            { backgroundColor: "rgba(239,68,68,0.14)" },
          ]}
        >
          <Ionicons
            name="alert-circle-outline"
            size={36}
            color={COLORS.danger}
          />
        </View>
        <Text style={styles.gateTitle}>Camera Unavailable</Text>
        <Text style={styles.gateBody}>
          No front camera was found on this device.
        </Text>
        <Pressable
          onPress={onClose}
          style={[styles.gateButton, { backgroundColor: "#374151" }]}
        >
          <Text style={styles.gateButtonText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  const cameraActive =
    isFocused && appActive && !submitting && !verificationError;

  return (
    <View style={styles.root}>
      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={cameraActive}
        outputs={cameraOutputs}
        constraints={cameraConstraints}
        photo={false}
        video={false}
        audio={false}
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
        <Pressable
          onPress={() => !submitting && onClose()}
          style={styles.closeBtn}
          disabled={submitting}
        >
          <Ionicons name="close" size={22} color="#fff" />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle}>Face Verification</Text>
          <Text style={styles.topBarSubtitle}>
            STEP 5 OF 5 — CONFIRM IDENTITY
          </Text>
        </View>
        <View style={styles.closeBtn} />
      </Animated.View>

      {/* Oval guide */}
      <View pointerEvents="none" style={styles.guideWrap}>
        <Animated.View
          style={[
            styles.guideOval,
            {
              borderColor: verified
                ? "rgba(16,185,129,0.95)"
                : "rgba(255,255,255,0.5)",
              transform: [
                {
                  scale: verified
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

        {verified && (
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
          {submitting ? (
            <ActivityIndicator size="small" color={COLORS.accent} />
          ) : (
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: verified
                    ? COLORS.success
                    : verificationError
                      ? COLORS.danger
                      : COLORS.accent,
                },
              ]}
            />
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
            {submitting
              ? "Submitting your vote…"
              : verified
                ? "Face verified — submitting"
                : verificationError
                  ? verificationError
                  : isScanning
                    ? "Checking…"
                    : status}
          </Animated.Text>
        </View>

        {!submitting && !verified && (
          <Text style={styles.helpText}>
            {verificationError
              ? "Tap Retry to try again."
              : "Hold still and look at the camera."}
          </Text>
        )}

        {!submitting && verified && (
          <Text style={styles.helpText}>
            Hold tight — your vote is being recorded.
          </Text>
        )}

        {verificationError && !submitting && (
          <Pressable
            style={[styles.actionBtn, styles.actionBtnPrimary]}
            onPress={() => {
              setVerificationError(null);
              setStatus("Center your face in the oval");
              hasDispatchedRef.current = false;
            }}
          >
            <Ionicons name="refresh" size={16} color="#fff" />
            <Text style={styles.actionBtnText}>Retry</Text>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
};

export default FinalFaceVerifyModal;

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

  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 170,
    paddingVertical: 13,
    paddingHorizontal: 26,
    borderRadius: 14,
    gap: 8,
    alignSelf: "center",
    marginTop: 14,
  },
  actionBtnPrimary: {
    backgroundColor: COLORS.accent,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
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
    backgroundColor: "rgba(59,130,246,0.16)",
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
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 13,
    marginTop: 22,
    minWidth: 170,
  },
  gateButtonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});