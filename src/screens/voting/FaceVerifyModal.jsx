// src/screens/voting/FaceVerifyModal.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import { View, Text, Pressable, StyleSheet, AppState } from "react-native";
import { Camera, useCameraPermission } from "react-native-vision-camera";
import {
  useNavigation,
  useRoute,
  useIsFocused,
} from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../../contexts/AuthContext";
import { useFaceRecognition } from "../../hooks/useFaceRecognition";
import { DEFAULT_MATCH_THRESHOLD } from "../../db/faceStore";

const FaceVerifyModal = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();

  const { returnRoute, returnParams } = route.params || {};

  const { hasPermission, requestPermission } = useCameraPermission();
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [status, setStatus] = useState("Center your face in the frame");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);

  const cameraRef = useRef(null);
  const hasDispatchedRef = useRef(false);

  useEffect(() => {
    if (hasPermission) return;
    (async () => {
      const granted = await requestPermission();
      if (!granted) setPermissionDenied(true);
    })();
  }, [hasPermission, requestPermission]);

  const handleMatched = () => {
    if (hasDispatchedRef.current) return;
    hasDispatchedRef.current = true;
    setVerified(true);
    setBusy(true);

    setTimeout(() => {
      navigation.navigate({
        name: returnRoute || "Voting",
        params: {
          ...(returnParams || {}),
          faceVerified: true,
          verifiedAt: Date.now(),
        },
        merge: true,
      });
    }, 800);
  };

  const { device, frameOutput, isScanning } = useFaceRecognition({
    mode: "recognize",
    autoScan: true,
    minIntervalMs: 500,
    threshold: DEFAULT_MATCH_THRESHOLD,
    currentUserId: user?.user_id,
    onMatch: (result) => {
      if (hasDispatchedRef.current) return;
      if (result) {
        setStatus(`✓ ${result.face.name}`);
        handleMatched();
      } else {
        setStatus("Face not recognized. Adjust your position.");
      }
    },
    onNoFaceFound: () => {
      if (!hasDispatchedRef.current) {
        setStatus("Center your face in the frame");
      }
    },
  });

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

  // Stable references: new arrays each render make <Camera> rebuild the
  // session (unbindAll -> "Camera is not active").
  const cameraOutputs = useMemo(() => [frameOutput], [frameOutput]);
  const cameraConstraints = useMemo(
    () => [{ resolutionBias: frameOutput }, { fps: 24 }],
    [frameOutput],
  );

  if (!hasPermission) {
    return (
      <View className="flex-1 bg-black items-center justify-center p-6">
        <Ionicons
          name="camera-outline"
          size={48}
          color="rgba(255,255,255,0.5)"
        />
        <Text className="text-white text-center mt-4 text-base">
          {permissionDenied
            ? "Camera permission denied. Please enable it in Settings."
            : "Requesting camera permission…"}
        </Text>
      </View>
    );
  }

  if (!device) {
    return (
      <View className="flex-1 bg-black items-center justify-center p-6">
        <Text className="text-white text-center text-base">
          Camera not available. Please try again in a moment.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={!verified && isFocused && appActive}
        outputs={cameraOutputs}
        constraints={cameraConstraints}
      />

      <View className="absolute inset-0 justify-between">
        <View className="flex-row items-center justify-between px-4 pt-12 pb-4">
          <Pressable
            onPress={() => navigation.goBack()}
            className="w-10 h-10 rounded-full bg-black/50 items-center justify-center"
            disabled={busy}
          >
            <Text className="text-white text-lg font-bold">✕</Text>
          </Pressable>
          <Text className="text-white text-base font-semibold">
            Face Verification
          </Text>
          <View className="w-10" />
        </View>

        <View className="flex-1 items-center justify-center">
          <View
            className="w-[260px] h-[320px] rounded-full border-[3px]"
            style={{
              borderColor: verified
                ? "rgba(76,175,80,0.9)"
                : "rgba(255,255,255,0.5)",
              backgroundColor: "rgba(255,255,255,0.03)",
            }}
          />
        </View>

        <View className="mx-5 mb-10 bg-black/70 rounded-2xl py-3.5 px-4 items-center">
          {verified ? (
            <>
              <Ionicons name="checkmark-circle" size={28} color="#4CAF50" />
              <Text className="text-green-400 text-base font-semibold mt-1">
                Verified
              </Text>
            </>
          ) : (
            <>
              <Text className="text-white text-base font-semibold text-center">
                {isScanning ? "Checking…" : status}
              </Text>
              <Text className="text-white/65 text-xs mt-1.5 text-center">
                Hold still and look at the camera
              </Text>
            </>
          )}
        </View>
      </View>
    </View>
  );
};

export default FaceVerifyModal;
