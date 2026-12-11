// src/screens/auth/FaceRegistrationScreen.tsx
import React, {
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo, { useNetInfo } from "@react-native-community/netinfo";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Linking,
  Vibration,
  Animated,
  ActivityIndicator,
  Easing,
  Dimensions,
  Modal,
  Image,
  type LayoutChangeEvent,
} from "react-native";
import { Camera, useCameraPermission } from "react-native-vision-camera";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  useFaceRecognition,
  POSE_YAW_RANGES,
} from "../../hooks/useFaceRecognition";
import {
  registerFaceAngles,
  deletePerson,
  getFaceCount,
} from "../../db/faceStore";
import type { FacePose } from "../../types/face";
import { useAuth } from "../../contexts/AuthContext";
import {
  uploadFaceRegistration,
  checkFaceDuplicate,
  getFaceAuthHeaders,
  getDeviceId,
} from "../../api/faceApi";
import {
  initFaceAudio,
  playBeep,
  playSuccess,
  unloadFaceAudio,
} from "../../services/faceAudio";
import { MODEL_VERSION } from "../../ml/modelVersion";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

interface PoseStep {
  pose: FacePose;
  label: string;
  instruction: string;
  yawRange: [number, number];
}

const POSE_STEPS: PoseStep[] = [
  {
    pose: "front",
    label: "Front",
    instruction: "Look straight at the camera",
    yawRange: POSE_YAW_RANGES.front,
  },
  {
    pose: "left",
    label: "Left",
    instruction: "Slowly turn your head to the LEFT",
    yawRange: POSE_YAW_RANGES.left,
  },
  {
    pose: "right",
    label: "Right",
    instruction: "Slowly turn your head to the RIGHT",
    yawRange: POSE_YAW_RANGES.right,
  },
];

const CAPTURE_COOLDOWN_MS = 800;
// Bumped: embeddings are now produced by the aligned, higher-resolution
// pipeline, so the server can tell them apart from old registrations.
const APP_VERSION = "1.1.0";

const poseMidYaw = (p: FacePose) =>
  (POSE_YAW_RANGES[p][0] + POSE_YAW_RANGES[p][1]) / 2;

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

// Same oval as the Face Login screen (280x360), scaled down on narrow phones.
const OVAL_W = Math.min(280, SCREEN_W * 0.74);
const OVAL_ASPECT = 360 / 280;
const OVAL_H = OVAL_W * OVAL_ASPECT;
// Breathing room kept above/below the oval inside the guide area.
const OVAL_VERTICAL_MARGIN = 28;

// Gate a little wider than the drawn oval so a slightly off-center face
// isn't rejected while the user is still settling into position.
const OVAL_GATE_TOLERANCE = 1.15;

// Used only until the screen has been measured (see computeOvalBounds).
const OVAL_BOUNDS_FALLBACK = {
  x: 0.5 - (OVAL_W / SCREEN_W) * OVAL_GATE_TOLERANCE * 0.5,
  y: 0.42 - (OVAL_H / SCREEN_H) * OVAL_GATE_TOLERANCE * 0.5,
  w: Math.min(1, (OVAL_W / SCREEN_W) * OVAL_GATE_TOLERANCE),
  h: Math.min(1, (OVAL_H / SCREEN_H) * OVAL_GATE_TOLERANCE),
};

/** Frames to average per pose. */
const SAMPLES_PER_POSE = 3;

/**
 * The camera fills the whole screen; the oval sits centered inside the
 * guide area (the space between the top bar and the bottom card). Both are
 * measured with onLayout, so the crop gate always matches the drawn oval.
 */
function computeOvalBounds(
  rootW: number,
  rootH: number,
  guideY: number,
  guideH: number,
  ovalW: number,
  ovalH: number,
) {
  const centerY = (guideY + guideH / 2) / rootH;
  const w = Math.min(1, (ovalW / rootW) * OVAL_GATE_TOLERANCE);
  const h = Math.min(1, (ovalH / rootH) * OVAL_GATE_TOLERANCE);
  return { x: 0.5 - w / 2, y: Math.max(0, centerY - h / 2), w, h };
}

const COLORS = {
  bg: "#0b1120",
  accent: "#3b82f6",
  accentSoft: "rgba(59,130,246,0.16)",
  success: "#10b981",
  warn: "#f59e0b",
  danger: "#ef4444",
};

const QUALITY_HINTS: Record<string, string> = {
  too_dark: "Too dark. Face a light source",
  too_bright: "Too bright. Avoid direct light",
  blurry: "Image is blurry. Hold still",
  inconsistent: "Hold your head steady",
  eyes_closed: "Keep your eyes open",
  head_tilted: "Keep your head upright",
  head_pitched: "Look level at the camera",
};

interface CapturedPose {
  embedding: Float32Array;
  image: string;
}

/**
 * Dev builds only: one readable line with the duplicate-check scores.
 *
 * The server only sends scores when
 *   FACE_DUP_DEBUG=true         (check passed / review)
 *   FACE_DUP_EXPOSE_MATCH=true  (blocked)
 * are set in its .env. Turn both off in production.
 */
function logDuplicateScores(
  stage: string,
  outcome: "ok" | "review" | "blocked",
  body: any,
) {
  if (!__DEV__) return;
  const info = body?.debug ?? body?.matched ?? null;
  const tag = `[FaceReg][${stage}] ${outcome.toUpperCase()}`;
  if (!info) {
    console.log(
      `${tag}: server sent no scores (set FACE_DUP_DEBUG=true and FACE_DUP_EXPOSE_MATCH=true on the server)`,
    );
    return;
  }
  const s = info.scores ?? {};
  const f = (v: unknown) => (typeof v === "number" ? v.toFixed(4) : "-");
  const overall = info.mean ?? info.similarity;
  console.log(
    `${tag} front=${f(s.front)} left=${f(s.left)} right=${f(s.right)} ` +
      `overall=${f(overall)} poses_passed=${info.poses_passed ?? "-"}` +
      (info.thresholds ? ` thresholds=${JSON.stringify(info.thresholds)}` : ""),
  );
}

interface DuplicateInfo {
  personId: string;
  // Only present when the server has face.duplicate.expose_match_details on.
  name: string | null;
  similarity: number | null;
  matchedPose: FacePose | null;
  isHardMatch: boolean;
}

/* ------------------------------------------------------------------ */
/* Memoised camera                                                     */
/* ------------------------------------------------------------------ */

type CameraViewProps = Pick<
  React.ComponentProps<typeof Camera>,
  "device" | "isActive" | "outputs" | "constraints" | "onSessionConfigSelected"
>;

// Registration state changes constantly (hints, progress, yaw meter).
// Memoising keeps those re-renders away from the native camera view.
const CameraView = React.memo(function CameraView(props: CameraViewProps) {
  return <Camera style={StyleSheet.absoluteFill} {...props} />;
});

interface AnimatedPressableProps {
  style?: any;
  onPress?: () => void;
  disabled?: boolean;
  children?: React.ReactNode;
  scaleTo?: number;
  accessibilityLabel?: string;
}

const AnimatedPressable: React.FC<AnimatedPressableProps> = ({
  style,
  onPress,
  disabled,
  children,
  scaleTo = 0.95,
  accessibilityLabel,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number, speed: number, bounciness: number) =>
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
      accessibilityLabel={accessibilityLabel}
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

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

const FaceRegistrationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { hasPermission, requestPermission } = useCameraPermission();
  const [permissionDenied, setPermissionDenied] = useState(false);

  const { user, updateUser, login } = useAuth() as any;
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const exitScreen = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace("Login");
  }, [navigation]);

  // ── ONLINE-ONLY GUARD ──
  // `null` means NetInfo hasn't decided yet; treat that as online so we don't
  // flash an offline warning on mount. Only an explicit `false` counts.
  const netInfo = useNetInfo();
  const isOffline =
    netInfo.isConnected === false || netInfo.isInternetReachable === false;
  const [isCameraActive, setIsCameraActive] = useState(false);
  // Set right before we navigate away: stops frame processing and the
  // camera first so no frame is mid-flight while the screen unmounts.
  const [isLeaving, setIsLeaving] = useState(false);

  const leaveTo = useCallback((go: () => void) => {
    setIsLeaving(true);
    setTimeout(go, 60);
  }, []);

  // ── REGISTER-ONCE GUARD ──
  // If the user already registered their face (server says yes), we
  // don't even open the camera. Show a "blocked" screen instead.
  const alreadyRegistered = !!user?.is_face_registered;

  useEffect(() => {
    if (hasPermission) return;
    (async () => {
      const granted = await requestPermission();
      if (!granted) setPermissionDenied(true);
    })();
  }, [hasPermission, requestPermission]);

  // ── AUDIO ──
  // Initialize face registration sounds on mount, release on unmount.
  useEffect(() => {
    initFaceAudio();
    return () => {
      unloadFaceAudio();
    };
  }, []);

  // Alert once each time the connection drops while this screen is open.
  const wasOfflineRef = useRef(false);
  useEffect(() => {
    if (isOffline && !wasOfflineRef.current) {
      Vibration.vibrate(120);
      Alert.alert(
        "No internet connection",
        "Face registration needs an internet connection and can't be done offline. Registration is paused until you're back online.",
      );
    }
    wasOfflineRef.current = isOffline;
  }, [isOffline]);

  const [stepIndex, setStepIndex] = useState(0);
  const [captured, setCaptured] = useState<
    Partial<Record<FacePose, CapturedPose>>
  >({});
  const [detectedPose, setDetectedPose] = useState<FacePose | "none">("none");
  const [detectedYaw, setDetectedYaw] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<string | null>(null);
  const [outsideOval, setOutsideOval] = useState(false);
  const [rootSize, setRootSize] = useState<{ w: number; h: number } | null>(
    null,
  );
  const [guideRect, setGuideRect] = useState<{ y: number; h: number } | null>(
    null,
  );
  // True once the server has accepted the registration (drives the check badge).
  const [registered, setRegistered] = useState(false);
  const [sampleProgress, setSampleProgress] = useState<{
    pose: FacePose;
    collected: number;
    total: number;
  } | null>(null);
  const [qualityHint, setQualityHint] = useState<string | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const outsideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The oval shrinks on short screens so it always fits between the top bar
  // and the bottom card instead of running underneath them.
  const ovalDims = useMemo(() => {
    const maxH = guideRect
      ? Math.max(180, guideRect.h - OVAL_VERTICAL_MARGIN)
      : OVAL_H;
    const h = Math.min(OVAL_H, maxH);
    const w = Math.min(OVAL_W, h / OVAL_ASPECT);
    return { w, h };
  }, [guideRect]);

  const ovalBounds = useMemo(
    () =>
      rootSize && guideRect
        ? computeOvalBounds(
            rootSize.w,
            rootSize.h,
            guideRect.y,
            guideRect.h,
            ovalDims.w,
            ovalDims.h,
          )
        : OVAL_BOUNDS_FALLBACK,
    [rootSize, guideRect, ovalDims],
  );

  const handleRootLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setRootSize((prev) =>
      prev && Math.abs(prev.w - width) < 1 && Math.abs(prev.h - height) < 1
        ? prev
        : { w: width, h: height },
    );
  }, []);

  const handleGuideLayout = useCallback((e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    setGuideRect((prev) =>
      prev && Math.abs(prev.y - y) < 1 && Math.abs(prev.h - height) < 1
        ? prev
        : { y, h: height },
    );
  }, []);

  useEffect(
    () => () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      if (outsideTimerRef.current) clearTimeout(outsideTimerRef.current);
    },
    [],
  );

  const [duplicate, setDuplicate] = useState<DuplicateInfo | null>(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);

  const lastCaptureAtRef = useRef(0);
  const autoSaveFiredRef = useRef(false);

  const currentStep = POSE_STEPS[stepIndex];
  const allCaptured = stepIndex >= POSE_STEPS.length;

  /* ---------------------- animations ---------------------- */

  const enterAnim = useRef(new Animated.Value(0)).current;
  const breatheAnim = useRef(new Animated.Value(0)).current;
  const scanAnim = useRef(new Animated.Value(0)).current;
  const ringStateAnim = useRef(new Animated.Value(0)).current; // 0 idle, 1 face seen, 2 matched, 3 outside
  const successAnim = useRef(new Animated.Value(0)).current;
  const textAnim = useRef(new Animated.Value(1)).current;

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
  }, [enterAnim, breatheAnim, scanAnim]);

  /* ---------------------- face recognition ---------------------- */

  const { device, frameOutput } = useFaceRecognition({
    mode: "register",
    targetPose: allCaptured ? null : currentStep!.pose,
    ovalBounds,
    // Stop capturing while the duplicate modal is up, the save is running,
    // or the device is offline.
    paused: showDuplicateModal || saving || isLeaving || isOffline,
    onFrameError: (message) => {
      Alert.alert(
        "Camera not supported",
        "This device's camera produced an unexpected image format, so your face can't be captured reliably. Please contact support.\n\n" +
          message,
      );
    },
    samplesPerPose: SAMPLES_PER_POSE,
    onSampleProgress: (pose, collected, total) => {
      setSampleProgress({ pose, collected, total });
    },
    onSampleRejected: (reason) => {
      setQualityHint(QUALITY_HINTS[reason] ?? "Hold still");
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      hintTimerRef.current = setTimeout(() => setQualityHint(null), 1500);
    },
    onFaceNotReady: (reason) => {
      setQualityHint(QUALITY_HINTS[reason] ?? "Hold still");
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      hintTimerRef.current = setTimeout(() => setQualityHint(null), 1500);
    },
    onFaceOutsideOval: () => {
      setOutsideOval(true);
      if (outsideTimerRef.current) clearTimeout(outsideTimerRef.current);
      outsideTimerRef.current = setTimeout(() => setOutsideOval(false), 400);
    },
    onPoseChange: (pose) => {
      setDetectedPose(pose);
      if (pose === "none") setDetectedYaw(0);
      else setDetectedYaw(poseMidYaw(pose));
    },
    onCaptured: (embedding, imageBase64) => {
      setSampleProgress(null);
      setQualityHint(null);
      const now = Date.now();
      if (now - lastCaptureAtRef.current < CAPTURE_COOLDOWN_MS) return;
      lastCaptureAtRef.current = now;

      const pose = POSE_STEPS[stepIndex]?.pose;
      if (!pose) return;

      const nextCaptured: Partial<Record<FacePose, CapturedPose>> = {
        ...captured,
        [pose]: { embedding, image: imageBase64 },
      };
      // Play beep sound on each sample capture
      playBeep();

      setCaptured(nextCaptured);
      setDetectedPose("none");
      setDetectedYaw(0);
      Vibration.vibrate(80);
      setStepIndex((i) => i + 1);
    },
  });

  /* ---------------------- persist helpers ---------------------- */

  const finishRegistration = useCallback(
    async (userId: string, email: string | null, password: string | null) => {
      setRegistered(true);
      setSaveProgress("Finalizing…");
      const loggedIn = !!(await AsyncStorage.getItem("access_token"));
      const nextUser = {
        ...(user || {}),
        user_id: Number(userId),
        is_face_registered: true,
      };
      await AsyncStorage.setItem("user", JSON.stringify(nextUser));
      if (loggedIn) updateUser?.(nextUser);

      Vibration.vibrate([0, 120, 80, 160]);
      // Play success chime when registration completes
      playSuccess();

      // Next step after registering a face: verify the school ID. Only done
      // when the IdVerification screen is registered in this navigator.
      const hasIdScreen = !!navigation
        .getState?.()
        ?.routeNames?.includes("IdVerification");

      const proceed = async () => {
        if (hasIdScreen) {
          // If the user isn't signed in yet, ID verification signs them in
          // when it finishes (or when they skip it).
          return navigation.replace("IdVerification", {
            signInAfter: !loggedIn,
          });
        }
        if (loggedIn) return exitScreen();
        if (email && password) {
          const result = await login(email, password);
          if (result.success) return;
        }
        navigation.replace("Login");
      };

      Alert.alert(
        "Registration Complete",
        "Your face has been registered.",
        [{ text: "Continue", onPress: () => leaveTo(proceed) }],
        { cancelable: false },
      );
    },
    [user, updateUser, login, navigation, exitScreen, leaveTo],
  );

  /* ---------------------- autosave ---------------------- */

  const persistFaceAndAcknowledge = useCallback(async () => {
    const { front, left, right } = captured;
    if (!front || !left || !right) return;

    // Hard stop: re-check the connection right now (the hook value can lag).
    // Nothing is saved or queued while offline.
    const net = await NetInfo.fetch();
    if (net.isConnected === false || net.isInternetReachable === false) {
      Alert.alert(
        "No internet connection",
        "Face registration can't be done offline. Please connect to the internet, then tap Retry.",
      );
      return;
    }

    setSaving(true);
    setSaveProgress("Checking existing registrations…");

    // Registration is ONLINE-ONLY. The server is the single source of truth
    // for "is this face already registered to another account", so if we
    // can't reach it we stop here. Nothing is saved on the phone and nothing
    // is queued; the user taps Retry once they have a connection.
    const stopWithError = (err: any, what: string) => {
      setSaving(false);
      setSaveProgress(null);
      const offline = !err?.response && err instanceof TypeError;
      Alert.alert(
        offline ? "Internet connection required" : "Registration failed",
        offline
          ? `Face registration needs an internet connection so your face can be checked against existing accounts. Please connect and tap Retry.\n\n(${what})`
          : `${err?.response?.data?.message ?? err?.message ?? "The server could not complete your registration."} (${err?.response?.status ?? "error"})`,
      );
    };

    const showDuplicate = (body: any) => {
      setSaving(false);
      setSaveProgress(null);
      setDuplicate({
        personId: String(body?.matched?.user_id ?? "server"),
        name: body?.matched?.name ?? null,
        similarity:
          body?.matched?.similarity != null
            ? Number(body.matched.similarity)
            : null,
        matchedPose: (body?.matched?.pose as FacePose) ?? null,
        isHardMatch: true,
      });
      setShowDuplicateModal(true);
    };

    try {
      const deviceId = await getDeviceId();
      const email =
        route.params?.email ?? (await AsyncStorage.getItem("login_email"));
      const password = await AsyncStorage.getItem("login_password");
      const userId = String(
        user?.user_id ??
          route.params?.userId ??
          (await AsyncStorage.getItem("user_id")) ??
          "",
      );
      if (!userId) {
        setSaving(false);
        Alert.alert("Error", "User ID not found. Please sign in again.");
        return;
      }
      const displayName =
        `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || "Voter";

      let authHeaders: any;
      try {
        authHeaders = await getFaceAuthHeaders(email, password);
      } catch (authErr: any) {
        stopWithError(authErr, "sign-in");
        return;
      }

      /* 1. Duplicate pre-check (required) */
      try {
        const dupRes = await checkFaceDuplicate({
          front_encoding: Array.from(front.embedding),
          left_encoding: Array.from(left.embedding),
          right_encoding: Array.from(right.embedding),
          device_id: deviceId,
        }, authHeaders);
        logDuplicateScores(
          "check",
          dupRes.data?.review ? "review" : "ok",
          dupRes.data,
        );
      } catch (checkErr: any) {
        const body = checkErr?.response?.data;
        if (
          checkErr?.response?.status === 409 &&
          body?.code === "FACE_DUPLICATE"
        ) {
          logDuplicateScores("check", "blocked", body);
          showDuplicate(body);
          return;
        }
        stopWithError(checkErr, "duplicate check");
        return;
      }

      /* 2. Save locally, then upload (required) */
      const hadLocalBefore = getFaceCount(userId) > 0;
      const rollbackLocal = () => {
        if (hadLocalBefore) return;
        try {
          deletePerson(userId);
        } catch (rollbackErr) {
          console.warn("[FaceReg] local rollback failed:", rollbackErr);
        }
      };

      registerFaceAngles(userId, displayName, {
        front: front.embedding,
        left: left.embedding,
        right: right.embedding,
      });

      setSaveProgress("Uploading to server…");
      try {
        await uploadFaceRegistration({
          front_encoding: Array.from(front.embedding),
          left_encoding: Array.from(left.embedding),
          right_encoding: Array.from(right.embedding),
          front_image: front.image,
          left_image: left.image,
          right_image: right.image,
          device_id: deviceId,
          app_version: APP_VERSION,
          model_version: MODEL_VERSION,
        }, authHeaders);
      } catch (err: any) {
        const status = err?.response?.status;
        const body = err?.response?.data;
        rollbackLocal();

        if (status === 409 && body?.code === "FACE_DUPLICATE") {
          logDuplicateScores("upload", "blocked", body);
          showDuplicate(body);
          return;
        }

        if (status === 409 && body?.code === "FACE_ALREADY_REGISTERED") {
          setSaving(false);
          setSaveProgress(null);
          Alert.alert(
            "Face Already Registered",
            "Your account already has a face registration. Only one face registration is allowed. Please contact an administrator if you need to reset it.",
            [
              {
                text: "OK",
                onPress: () => leaveTo(exitScreen),
              },
            ],
          );
          return;
        }

        stopWithError(err, "upload");
        return;
      }

      await finishRegistration(userId, email, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save face.";
      Alert.alert("Error", msg);
      setSaving(false);
      setSaveProgress(null);
    }
  }, [
    captured,
    user,
    route.params,
    finishRegistration,
    exitScreen,
    leaveTo,
  ]);

  useEffect(() => {
    if (!allCaptured) return;
    if (autoSaveFiredRef.current) return;
    autoSaveFiredRef.current = true;

    const t = setTimeout(() => {
      persistFaceAndAcknowledge();
    }, 350);
    return () => clearTimeout(t);
  }, [allCaptured, persistFaceAndAcknowledge]);

  /* ---------------------- secondary actions ---------------------- */

  const handleRetake = useCallback(() => {
    const prevIndex = Math.max(0, stepIndex - 1);
    const prevPose = POSE_STEPS[prevIndex]?.pose;
    setStepIndex(prevIndex);
    if (prevPose) {
      setCaptured((c) => {
        const next = { ...c };
        delete next[prevPose];
        return next;
      });
    }
    setSampleProgress(null);
    setQualityHint(null);
    autoSaveFiredRef.current = false;
  }, [stepIndex]);

  const handleStartOver = useCallback(() => {
    setStepIndex(0);
    setCaptured({});
    setSampleProgress(null);
    setQualityHint(null);
    lastCaptureAtRef.current = 0;
    autoSaveFiredRef.current = false;
    setSaveProgress(null);
    setSaving(false);
    setDuplicate(null);
    setShowDuplicateModal(false);
    setRegistered(false);
  }, []);

  /* ---------------------- duplicate alert ---------------------- */

  const handleCancelDuplicate = useCallback(() => {
    setShowDuplicateModal(false);
    setDuplicate(null);
    handleStartOver();
  }, [handleStartOver]);

  /* ---------------------- derived UI state ---------------------- */

  const faceDetected = detectedPose !== "none";
  const poseMatches = !allCaptured && detectedPose === currentStep?.pose;

  const ovalState: "idle" | "detected" | "matched" | "outside" = outsideOval
    ? "outside"
    : poseMatches
      ? "matched"
      : faceDetected
        ? "detected"
        : "idle";

  const statusText = useMemo(() => {
    if (isOffline) return "No internet. Registration paused";
    if (saving) return saveProgress ?? "Saving…";
    if (allCaptured) return "All angles captured";
    if (qualityHint) return qualityHint;
    if (outsideOval) return "Center your face inside the oval";

    const progress =
      sampleProgress && sampleProgress.pose === currentStep?.pose
        ? ` (${sampleProgress.collected}/${sampleProgress.total})`
        : "";
    if (poseMatches) return `Hold still…${progress}`;
    if (progress) return `${currentStep!.instruction}${progress}`;
    if (faceDetected) return currentStep!.instruction;
    return "Position your face inside the oval";
  }, [
    isOffline,
    allCaptured,
    saving,
    saveProgress,
    qualityHint,
    outsideOval,
    sampleProgress,
    poseMatches,
    faceDetected,
    currentStep,
  ]);

  // Fresh arrays every render make the camera reconfigure its session each
  // time state changes, which is a major source of lag and crashes.
  const cameraOutputs = useMemo(() => [frameOutput], [frameOutput]);
  const cameraConstraints = useMemo(() => [{ fps: 10 }], []);
  const handleSessionConfigSelected = useCallback(
    () => setIsCameraActive(true),
    [],
  );

  const ringTarget = registered
    ? 2
    : ovalState === "outside"
      ? 3
      : ovalState === "matched"
        ? 2
        : ovalState === "detected"
          ? 1
          : 0;

  useEffect(() => {
    Animated.timing(ringStateAnim, {
      toValue: ringTarget,
      duration: 300,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [ringTarget, ringStateAnim]);

  useEffect(() => {
    textAnim.setValue(0);
    Animated.timing(textAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [statusText, registered, textAnim]);

  useEffect(() => {
    if (!registered) return;
    successAnim.setValue(0);
    Animated.spring(successAnim, {
      toValue: 1,
      friction: 5,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [registered, successAnim]);

  /* ---------------------- EARLY RETURNS ---------------------- */

  // ── REGISTER-ONCE GUARD ──
  if (alreadyRegistered && !saving) {
    return (
      <View style={styles.gate}>
        <View
          style={[styles.gateIcon, { backgroundColor: "rgba(16,185,129,0.14)" }]}
        >
          <Ionicons name="shield-checkmark" size={36} color={COLORS.success} />
        </View>
        <Text style={styles.gateTitle}>Face Already Registered</Text>
        <Text style={styles.gateBody}>
          Your account already has a face registration. Only one face
          registration is allowed per account.
        </Text>
        <Text style={styles.gateHint}>
          If you need to update your face, please contact an administrator.
        </Text>
        <AnimatedPressable style={styles.gateButton} onPress={exitScreen}>
          <Text style={styles.gateButtonText}>Back</Text>
        </AnimatedPressable>
      </View>
    );
  }

  if (!hasPermission) {
    return (
      <View style={styles.gate}>
        <View style={styles.gateIcon}>
          <Ionicons name="camera-outline" size={36} color={COLORS.accent} />
        </View>
        <Text style={styles.gateTitle}>Camera Access</Text>
        <Text style={styles.gateBody}>
          {permissionDenied
            ? "Camera permission was denied. Enable it in Settings to register your face."
            : "Requesting camera permission…"}
        </Text>
        {permissionDenied ? (
          <AnimatedPressable
            style={styles.gateButton}
            onPress={() => Linking.openSettings()}
          >
            <Ionicons name="settings-outline" size={16} color="#fff" />
            <Text style={styles.gateButtonText}>Open Settings</Text>
          </AnimatedPressable>
        ) : null}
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

  /* ---------------------- render ---------------------- */

  const ringColor = ringStateAnim.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [
      "rgba(255,255,255,0.45)",
      "rgba(59,130,246,0.95)",
      "rgba(16,185,129,0.95)",
      "rgba(239,68,68,0.95)",
    ],
  });

  const dotColor = registered
    ? COLORS.success
    : ovalState === "outside"
      ? COLORS.danger
      : ovalState === "matched"
        ? COLORS.success
        : ovalState === "detected"
          ? COLORS.warn
          : COLORS.accent;

  const headline = registered ? "Face registered" : statusText;

  const scanTranslate = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, ovalDims.h - 14],
  });

  const showActions =
    (stepIndex > 0 && !allCaptured) ||
    (allCaptured && !saving && !showDuplicateModal);

  return (
    <View style={styles.root} onLayout={handleRootLayout}>
      <CameraView
        device={device}
        isActive={isCameraActive && !isLeaving && !isOffline}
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
          onPress={() => !saving && leaveTo(exitScreen)}
          style={styles.closeBtn}
          disabled={saving}
          accessibilityLabel="Cancel registration"
        >
          <Ionicons name="close" size={22} color="#fff" />
        </AnimatedPressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle}>Face Registration</Text>
          <Text style={styles.topBarSubtitle}>VOTER VERIFICATION</Text>
        </View>
        <View style={styles.topBarSpacer} />
      </Animated.View>

      {isOffline ? (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline" size={18} color="#fff" />
          <Text style={styles.offlineBannerText}>
            You're offline. Face registration can't continue without internet.
          </Text>
        </View>
      ) : null}

      {/* Face guide */}
      <View
        pointerEvents="none"
        style={styles.guideWrap}
        onLayout={handleGuideLayout}
      >
        <View style={{ width: ovalDims.w, height: ovalDims.h }}>
          <Animated.View
            style={[
              styles.guideOval,
              {
                borderColor: ringColor,
                transform: [
                  {
                    scale: registered
                      ? 1
                      : breatheAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 1.02],
                        }),
                  },
                ],
              },
            ]}
          />

          {/* Scan line */}
          {!registered && !allCaptured ? (
            <View style={styles.scanClip}>
              <Animated.View
                style={[
                  styles.scanLine,
                  { transform: [{ translateY: scanTranslate }] },
                ]}
              />
            </View>
          ) : null}

          {/* Corner brackets, around the oval */}
          {[
            { top: -6, left: -6, rotate: "0deg" },
            { top: -6, right: -6, rotate: "90deg" },
            { bottom: -6, right: -6, rotate: "180deg" },
            { bottom: -6, left: -6, rotate: "270deg" },
          ].map((pos: any, i) => (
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

          {registered ? (
            <View style={styles.successWrap}>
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
            </View>
          ) : null}
        </View>

        {__DEV__ ? (
          <View style={styles.devPreviewWrap}>
            <DevCropPreview captured={captured} />
          </View>
        ) : null}
      </View>

      {/* Bottom card */}
      <Animated.View
        style={[
          styles.bottomCard,
          {
            paddingBottom: insets.bottom + 14,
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
          {saving && !registered ? (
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
        {allCaptured ? (
          <Text style={styles.helpText}>
            Keep this screen open while we check and save your face.
          </Text>
        ) : null}

        {!allCaptured ? (
          <YawMeter yaw={detectedYaw} targetRange={currentStep!.yawRange} />
        ) : null}

        <PoseProgress
          steps={POSE_STEPS}
          captured={captured}
          currentIndex={stepIndex}
        />

        {/* Fixed-height slot so the oval never jumps when buttons appear. */}
        <View style={styles.actionSlot}>
          {showActions ? (
            <View style={styles.actionRow}>
              {stepIndex > 0 && !allCaptured ? (
                <Pressable
                  onPress={handleRetake}
                  style={[styles.btn, styles.btnSecondary]}
                  disabled={saving}
                >
                  <Ionicons name="arrow-undo" size={16} color="#fff" />
                  <Text style={styles.btnText}>Retake</Text>
                </Pressable>
              ) : null}

              {allCaptured && !saving && !showDuplicateModal ? (
                <Pressable
                  onPress={persistFaceAndAcknowledge}
                  disabled={isOffline}
                  style={[
                    styles.btn,
                    styles.btnSecondary,
                    isOffline && styles.btnDisabled,
                  ]}
                >
                  <Ionicons name="cloud-upload" size={16} color="#fff" />
                  <Text style={styles.btnText}>Retry</Text>
                </Pressable>
              ) : null}

              {allCaptured && !saving && !showDuplicateModal ? (
                <Pressable
                  onPress={handleStartOver}
                  style={[styles.btn, styles.btnSecondary]}
                >
                  <Ionicons name="refresh" size={16} color="#fff" />
                  <Text style={styles.btnText}>Start over</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </Animated.View>

      {/* Duplicate modal (alert-style, no takeover) */}
      <Modal
        visible={showDuplicateModal}
        transparent
        animationType="fade"
        presentationStyle="overFullScreen"
        onRequestClose={handleCancelDuplicate}
      >
        <View style={styles.dupModalOverlay}>
          <View style={styles.dupModalCard}>
            <View style={styles.dupIconRing}>
              <View style={styles.dupIconWrap}>
                <Ionicons name="alert" size={36} color={COLORS.danger} />
              </View>
            </View>

            <Text style={styles.dupTitle}>Face Already Registered</Text>
            <Text style={styles.dupBody}>
              This face is already registered to another voter account, so it
              can't be used again.
            </Text>

            {duplicate?.name ? (
              <View style={styles.dupMatchRow}>
                <View style={styles.dupAvatar}>
                  <Ionicons name="person" size={18} color="#fff" />
                </View>
                <View style={styles.dupMatchInfo}>
                  <Text style={styles.dupMatchLabel}>MATCHED ACCOUNT</Text>
                  <Text style={styles.dupName} numberOfLines={1}>
                    {duplicate.name}
                  </Text>
                </View>
                {duplicate.similarity != null ? (
                  <View style={styles.dupBadge}>
                    <Text style={styles.dupBadgeText}>
                      {(duplicate.similarity * 100).toFixed(1)}%
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.dupNote}>
              <Ionicons
                name="information-circle-outline"
                size={17}
                color="rgba(255,255,255,0.6)"
                style={styles.dupNoteIcon}
              />
              <Text style={styles.dupHint}>
                If you believe this is an error, please contact an
                administrator. Only an administrator can reset registered face.
              </Text>
            </View>

            <AnimatedPressable
              style={styles.dupBtn}
              onPress={handleCancelDuplicate}
            >
              <Text style={styles.dupBtnText}>OK</Text>
            </AnimatedPressable>
          </View>
        </View>
      </Modal>
    </View>
  );
};

/* ------------------------------------------------------------------ */
/* Yaw meter                                                           */
/* ------------------------------------------------------------------ */

interface YawMeterProps {
  yaw: number;
  targetRange: [number, number];
}

const YawMeter: React.FC<YawMeterProps> = ({ yaw, targetRange }) => {
  const clamp = (v: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, v));
  const toFrac = (deg: number) => clamp((deg + 60) / 120, 0, 1);
  const inBand = yaw >= targetRange[0] && yaw <= targetRange[1];
  const bandLeft = toFrac(targetRange[0]);
  const bandRight = toFrac(targetRange[1]);
  const indicatorLeft = toFrac(yaw);

  return (
    <View style={styles.meterWrapper}>
      <View style={styles.meterTrack}>
        <View
          style={[
            styles.meterBand,
            {
              left: `${bandLeft * 100}%`,
              width: `${(bandRight - bandLeft) * 100}%`,
            },
          ]}
        />
        <View
          style={[
            styles.meterIndicator,
            {
              left: `${indicatorLeft * 100}%`,
              backgroundColor: inBand ? "#7BC79E" : "#F0B429",
            },
          ]}
        />
      </View>
      <Text style={styles.meterLabel}>
        {inBand ? "In range" : "Turn further"}
      </Text>
    </View>
  );
};

/* ------------------------------------------------------------------ */
/* Pose progress                                                       */
/* ------------------------------------------------------------------ */

/* Dev builds only: the exact crops the model sees (faces must be upright). */
const DevCropPreview: React.FC<{
  captured: Partial<Record<FacePose, CapturedPose>>;
}> = ({ captured }) => {
  const poses = (["front", "left", "right"] as FacePose[]).filter(
    (p) => captured[p] != null,
  );
  if (poses.length === 0) return null;
  return (
    <View style={styles.devPreviewRow}>
      {poses.map((p) => {
        const img = captured[p]!.image;
        const mime = img.startsWith("/9j/") ? "jpeg" : "png";
        return (
          <View key={p} style={styles.devPreviewItem}>
            <Image
              source={{ uri: `data:image/${mime};base64,${img}` }}
              style={styles.devPreviewImg}
            />
            <Text style={styles.devPreviewLabel}>{p}</Text>
          </View>
        );
      })}
    </View>
  );
};

interface PoseProgressProps {
  steps: PoseStep[];
  captured: Partial<Record<FacePose, CapturedPose>>;
  currentIndex: number;
}

const PoseProgress: React.FC<PoseProgressProps> = ({
  steps,
  captured,
  currentIndex,
}) => (
  <View style={styles.progressRow}>
    {steps.map((step, i) => {
      const done = captured[step.pose] != null;
      const active = i === currentIndex && !done;
      return (
        <View key={step.pose} style={styles.progressItem}>
          <View
            style={[
              styles.progressCircle,
              done && styles.progressCircleDone,
              active && styles.progressCircleActive,
            ]}
          >
            {done ? (
              <Ionicons name="checkmark" size={18} color="#fff" />
            ) : (
              <Text
                style={[
                  styles.progressNumber,
                  active && styles.progressNumberActive,
                ]}
              >
                {i + 1}
              </Text>
            )}
          </View>
          <Text
            style={[
              styles.progressLabel,
              active && styles.progressLabelActive,
            ]}
          >
            {step.label}
          </Text>
        </View>
      );
    })}
  </View>
);

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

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

  offlineBanner: {
    position: "absolute",
    top: 112,
    left: 16,
    right: 16,
    zIndex: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: "#C2321F",
  },
  offlineBannerText: { flex: 1, color: "#fff", fontSize: 13, fontWeight: "600" },

  guideWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  topBarSpacer: { width: 40, height: 40 },
  guideOval: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    borderWidth: 3,
    borderStyle: "dashed",
  },
  scanClip: {
    ...StyleSheet.absoluteFillObject,
    left: 12,
    right: 12,
    overflow: "hidden",
    borderRadius: 999,
  },
  successWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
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
    width: 26,
    height: 26,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: "#fff",
    borderTopLeftRadius: 12,
  },
  successBadge: {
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
    paddingTop: 16,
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

  meterWrapper: { marginTop: 12, width: "100%", alignItems: "center" },
  meterTrack: {
    width: "100%",
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.15)",
    overflow: "visible",
    position: "relative",
  },
  meterBand: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(59,130,246,0.45)",
    borderRadius: 3,
  },
  meterIndicator: {
    position: "absolute",
    top: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    borderWidth: 2,
    borderColor: "#fff",
  },
  meterLabel: {
    marginTop: 10,
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
    letterSpacing: 0.4,
  },

  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 12,
  },
  progressItem: { alignItems: "center", flex: 1 },
  progressCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  progressCircleActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },
  progressCircleDone: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.success,
  },
  progressNumber: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 15,
    fontWeight: "700",
  },
  progressNumberActive: { color: "#fff" },
  progressLabel: {
    marginTop: 6,
    fontSize: 12,
    color: "rgba(255,255,255,0.5)",
    fontWeight: "600",
  },
  progressLabelActive: { color: "#fff" },

  actionSlot: { height: 54, justifyContent: "flex-end" },
  actionRow: { flexDirection: "row", gap: 12, justifyContent: "center" },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 14,
  },
  btnSecondary: { backgroundColor: "rgba(255,255,255,0.1)" },
  btnText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  btnDisabled: { opacity: 0.4 },

  devPreviewWrap: { position: "absolute", top: 0, right: 8 },
  devPreviewRow: { flexDirection: "row", gap: 4 },
  devPreviewItem: { alignItems: "center" },
  devPreviewImg: { width: 30, height: 30, borderRadius: 6 },
  devPreviewLabel: { fontSize: 10, color: "#94A3B8", marginTop: 2 },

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
  gateHint: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 17,
    maxWidth: 280,
    marginTop: 8,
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

  dupModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(5,8,16,0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  dupModalCard: {
    backgroundColor: "#0f172a",
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 22,
    width: "100%",
    maxWidth: 380,
    alignItems: "stretch",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    elevation: 24,
  },
  dupIconRing: {
    alignSelf: "center",
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "rgba(239,68,68,0.08)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  dupIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(239,68,68,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  dupTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
    marginBottom: 8,
  },
  dupBody: {
    fontSize: 14,
    color: "rgba(255,255,255,0.68)",
    textAlign: "center",
    lineHeight: 20,
  },
  dupMatchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 18,
    padding: 12,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  dupAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  dupMatchInfo: { flex: 1 },
  dupMatchLabel: {
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: "700",
    color: "rgba(255,255,255,0.45)",
    marginBottom: 2,
  },
  dupName: { fontSize: 15, fontWeight: "700", color: "#fff" },
  dupBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(239,68,68,0.16)",
  },
  dupBadgeText: { fontSize: 12, fontWeight: "800", color: "#fca5a5" },
  dupNote: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  dupNoteIcon: { marginTop: 1 },
  dupHint: {
    flex: 1,
    fontSize: 12,
    color: "rgba(255,255,255,0.58)",
    lineHeight: 17,
  },
  dupBtn: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: COLORS.accent,
  },
  dupBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});

export default FaceRegistrationScreen;