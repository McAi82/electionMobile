// src/screens/voting/VotingScreen.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  Animated,
  Image,
  AppState,
  Linking,
  TextInput,
} from "react-native";
import {
  useRoute,
  useNavigation,
  useIsFocused,
} from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { getUserPhotoUrl } from "../../utils/photo";

import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp, ScaleIn, Pulse } from "../../components/common/Animations";
import { getBaseUrl } from "../../config/api";
import { useElectionWithResults } from "../../hooks/useElections";
import { useBallot } from "../../hooks/useCandidates";
import { useVoteStatus, useCastVote } from "../../hooks/useVotes";
import { getFaceCount } from "../../db/faceStore";
import { voteAPI } from "../../api/votes";

// Route name of FaceVerifyModal in your navigator (adjust if different)
const FACE_VERIFY_ROUTE = "FaceVerify";

const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${getBaseUrl()}${path}`;
};

// ============================================================
// ProgressBar
// ============================================================
const ProgressBar = ({ progress }) => (
  <View className="h-1.5 bg-white/30 rounded-full overflow-hidden">
    <Animated.View
      className="h-full bg-secondary-500 rounded-full"
      style={{
        width: progress.interpolate({
          inputRange: [0, 100],
          outputRange: ["0%", "100%"],
        }),
      }}
    />
  </View>
);

// ============================================================
// Candidate Option
// ============================================================
const CandidateOption = ({
  candidate,
  isSelected,
  isAbstain,
  onSelect,
  index,
  disabled = false,
}) => {
  const { theme } = useTheme();

  if (candidate === null && isAbstain) {
    return (
      <FadeInUp delay={index * 50}>
        <TouchableOpacity
          className={`flex-row items-center p-4 rounded-xl mb-3 border-2 ${
            isSelected
              ? "border-gray-500 bg-gray-100"
              : "border-gray-200 bg-white"
          } ${disabled ? "opacity-50" : ""}`}
          style={SHADOWS.sm}
          onPress={onSelect}
          activeOpacity={disabled ? 1 : 0.7}
          disabled={disabled}
        >
          <View
            className={`w-6 h-6 rounded-full border-2 mr-3 items-center justify-center ${
              isSelected ? "border-gray-500 bg-gray-500" : "border-gray-300"
            }`}
          >
            {isSelected && (
              <Ionicons name="checkmark" size={14} color="white" />
            )}
          </View>
          <View className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center mr-3">
            <Ionicons
              name="remove-circle-outline"
              size={28}
              color={COLORS.neutral[400]}
            />
          </View>
          <View className="flex-1">
            <Text className="font-semibold text-gray-600 text-base">
              Abstain
            </Text>
            <Text className="text-gray-400 text-xs">
              Choose not to vote for this position
            </Text>
          </View>
        </TouchableOpacity>
      </FadeInUp>
    );
  }

  const getName = () => {
    if (!candidate) return "Unknown Candidate";
    if (candidate.user?.first_name) {
      return `${candidate.user.first_name} ${candidate.user.last_name || ""}`;
    }
    return candidate.candidate_name || candidate.name || "Candidate";
  };
  const getParty = () => {
    if (!candidate) return null;
    return candidate.partylist?.name || candidate.partylist_name || null;
  };
  const getCourse = () => {
    const u = candidate.user || candidate;
    if (!u) return "N/A";
    if (u.course && typeof u.course === "object") {
      return u.course.course_code || u.course.course_name || "N/A";
    }
    return typeof u.course === "string" ? u.course : "N/A";
  };
  const getYear = () => {
    const u = candidate.user || candidate;
    return u?.year_level || u?.year || null;
  };

  const name = getName();
  const party = getParty();
  const photo =
    getUserPhotoUrl(candidate.user) || getImageUrl(candidate.photo_url);
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);
  const primary = theme.solid?.primary || theme.primary[800] || "#1a237e";

  return (
    <FadeInUp delay={index * 50}>
      <TouchableOpacity
        className={`flex-row items-center p-4 rounded-xl mb-3 border-2 ${
          isSelected
            ? "border-green-500 bg-green-50"
            : "border-gray-200 bg-white"
        } ${disabled ? "opacity-50" : ""}`}
        style={SHADOWS.sm}
        onPress={onSelect}
        activeOpacity={disabled ? 1 : 0.7}
        disabled={disabled}
      >
        <View
          className={`w-6 h-6 rounded-full border-2 mr-3 items-center justify-center ${
            isSelected ? "border-green-500 bg-green-500" : "border-gray-300"
          }`}
        >
          {isSelected && <Ionicons name="checkmark" size={14} color="white" />}
        </View>
        <View className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center overflow-hidden mr-3">
          {photo ? (
            <Image source={{ uri: photo }} className="w-full h-full" />
          ) : (
            <View
              className="w-full h-full items-center justify-center"
              style={{ backgroundColor: primary }}
            >
              <Text className="text-white font-bold text-sm">{initials}</Text>
            </View>
          )}
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-gray-800 text-base">{name}</Text>
          {party && party !== "Independent" && (
            <Text className="text-gray-500 text-xs mt-0.5">{party}</Text>
          )}
          <View className="flex-row mt-2">
            <View className="bg-gray-100 rounded-full px-2 py-0.5 mr-2">
              <Text className="text-xs text-gray-600">{getCourse()}</Text>
            </View>
            {getYear() && (
              <View className="bg-gray-100 rounded-full px-2 py-0.5">
                <Text className="text-xs text-gray-600">Year {getYear()}</Text>
              </View>
            )}
          </View>
        </View>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
        )}
      </TouchableOpacity>
    </FadeInUp>
  );
};

// ============================================================
// Review Item
// ============================================================
const ReviewItem = ({ position, candidate, isAbstain, isLast }) => {
  const name = isAbstain
    ? "Abstained"
    : candidate?.user?.first_name
      ? `${candidate.user.first_name} ${candidate.user.last_name || ""}`
      : candidate?.candidate_name || "Selected";
  const isAbs = isAbstain || name === "Abstained";

  return (
    <View className={`py-3 ${!isLast ? "border-b border-gray-100" : ""}`}>
      <Text className="text-xs text-gray-500">
        {position.category || "Position"}
      </Text>
      <View className="flex-row justify-between items-center mt-1">
        <Text className="font-medium text-gray-800">{position.title}</Text>
        <Text
          className={`font-semibold text-sm ${
            isAbs ? "text-gray-400" : "text-primary-600"
          }`}
        >
          {isAbs ? "⛔ ABSTAINED" : name}
        </Text>
      </View>
    </View>
  );
};

// ============================================================
// Main VotingScreen
// ============================================================
const VotingScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const { user } = useAuth();
  const { theme } = useTheme();
  const { id: electionId } = route.params || {};

  const [election, setElection] = useState(null);
  const [ballot, setBallot] = useState([]);
  const [selections, setSelections] = useState({});
  const [abstentions, setAbstentions] = useState({});
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasVoted, setHasVoted] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [receiptCode, setReceiptCode] = useState("");

  // ---- Step 4: OTP ------------------------------------------------
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);

  // Verified token from server; held until face re-check passes
  const [verifiedOtpToken, setVerifiedOtpToken] = useState(null);

  const [castVoteError, setCastVoteError] = useState(null);
  const submitInFlightRef = useRef(false);

  // ---- Location ---------------------------------------------------
  const [voteLocation, setVoteLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationAttempted, setLocationAttempted] = useState(false);

  // ---- Face gate (verified ONCE before entering the ballot) ------
  // FaceVerifyModal navigates back here with { faceVerified: true }.
  const faceVerified = route.params?.faceVerified === true;
  const gateRequestedRef = useRef(false);
  const [noLocalFace, setNoLocalFace] = useState(false);
  const [localFaceChecked, setLocalFaceChecked] = useState(false);

  const isVotingCompleteRef = useRef(false);
  const isMountedRef = useRef(true);

  const [hasSelectedForCurrentPosition, setHasSelectedForCurrentPosition] =
    useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  // ---- TanStack Query --------------------------------------------
  const { data: electionData, isLoading: electionLoading } =
    useElectionWithResults(electionId, { enabled: !!electionId });

  const { data: ballotData = [], isLoading: ballotLoading } = useBallot(
    electionId,
    { enabled: !!electionId },
  );

  const { data: voteStatus, refetch: refetchVoteStatus } = useVoteStatus(
    electionId,
    { enabled: !!electionId },
  );

  const { mutate: castVote, isPending: isCasting } = useCastVote();

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ---- Local face check -----------------------------------------
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const count = await getFaceCount(user?.user_id);
        if (mounted && count === 0) setNoLocalFace(true);
      } catch (e) {
      } finally {
        if (mounted) setLocalFaceChecked(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user?.user_id]);

  // ---- One-time face verification gate ---------------------------
  useEffect(() => {
    if (!electionId || !isFocused || faceVerified) return;
    if (!localFaceChecked || noLocalFace || hasVoted) return;

    if (!gateRequestedRef.current) {
      gateRequestedRef.current = true;
      navigation.navigate(FACE_VERIFY_ROUTE, {
        returnRoute: "Voting",
        returnParams: { id: electionId },
      });
    } else {
      // Came back without verifying (user closed the modal)
      navigation.goBack();
    }
  }, [isFocused, faceVerified, localFaceChecked, noLocalFace, hasVoted, electionId]);


  // ============================================================
  // Location — prefetch with retries + manual retry handler
  // ============================================================
  const fetchLocationOnce = async (timeoutMs = 8000) => {
    try {
      const { getVoteLocation } = require("../../utils/location");
      return await getVoteLocation({ timeoutMs });
    } catch (e) {
      console.warn("[location] fetch failed:", e?.message || e);
      return null;
    }
  };

  const prefetchLocation = async () => {
    if (voteLocation) return voteLocation;
    if (locationLoading) return null;

    setLocationLoading(true);
    try {
      // 1st attempt
      let loc = await fetchLocationOnce(8000);

      // 2nd attempt (last-known fallback / fresh GPS)
      if (!loc) {
        console.log("[location] first attempt failed, retrying…");
        loc = await fetchLocationOnce(6000);
      }

      if (loc) {
        setVoteLocation(loc);
      }
      setLocationAttempted(true);
      return loc;
    } finally {
      setLocationLoading(false);
    }
  };

  // Initial prefetch on mount
  useEffect(() => {
    if (!electionId) return;
    let cancelled = false;

    (async () => {
      const loc = await prefetchLocation();
      if (!cancelled && loc) {
        console.log("[location] captured on mount:", loc);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [electionId]);

  const handleRetryLocation = async () => {
    // Reset so we attempt fresh
    setVoteLocation(null);
    setLocationAttempted(false);
    const loc = await prefetchLocation();
    if (loc) {
      Alert.alert("Location captured", "Your location has been recorded.");
    } else {
      Alert.alert(
        "Location unavailable",
        "We couldn't capture your location. Your vote will still be recorded without it.",
      );
    }
  };

  // ---- Election + ballot hydration ------------------------------
  useEffect(() => {
    if (electionData) setElection(electionData);
  }, [electionData]);

  useEffect(() => {
    if (ballotData.length > 0) {
      const validBallot = ballotData.filter(
        (position) => position.candidates && position.candidates.length > 0,
      );
      setBallot(validBallot);
      const initSel = {};
      const initAbst = {};
      validBallot.forEach((p) => {
        initSel[p.position_id] = null;
        initAbst[p.position_id] = false;
      });
      setSelections(initSel);
      setAbstentions(initAbst);
    }
    setLoading(false);
  }, [ballotData]);

  // ---- Already-voted guard --------------------------------------
  useEffect(() => {
    if (voteStatus?.has_voted) {
      setHasVoted(true);
      isVotingCompleteRef.current = true;
      Alert.alert(
        "Already Voted",
        "You have already cast your vote in this election.",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    }
  }, [voteStatus]);

  useEffect(() => {
    if (!electionId) {
      Alert.alert("Error", "No election selected", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
      return;
    }
    const t = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }, 100);
    return () => clearTimeout(t);
  }, [electionId]);

  useEffect(() => {
    const progress = ((currentStep + 1) / (ballot.length || 1)) * 100;
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentStep, ballot.length]);

  useEffect(() => {
    if (ballot.length > 0 && currentStep < ballot.length) {
      const pos = ballot[currentStep];
      if (pos) {
        const isSel =
          selections[pos.position_id] !== undefined &&
          selections[pos.position_id] !== null;
        const isAbst = abstentions[pos.position_id] === true;
        setHasSelectedForCurrentPosition(isSel || isAbst);
      }
    } else {
      setHasSelectedForCurrentPosition(false);
    }
  }, [currentStep, ballot, selections, abstentions]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active" && isVotingCompleteRef.current) return;
    });
    return () => sub.remove();
  }, []);

  // ---- OTP cooldown tick ----------------------------------------
  useEffect(() => {
    if (otpResendCooldown <= 0) return;
    const t = setInterval(
      () => setOtpResendCooldown((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => clearInterval(t);
  }, [otpResendCooldown]);

  // ============================================================
  // Selection handlers
  // ============================================================
  const handleSelectCandidate = (positionId, candidateId) => {
    setSelections((prev) => ({ ...prev, [positionId]: candidateId }));
    setAbstentions((prev) => ({ ...prev, [positionId]: false }));
  };
  const handleAbstain = (positionId) => {
    setSelections((prev) => ({ ...prev, [positionId]: null }));
    setAbstentions((prev) => ({ ...prev, [positionId]: true }));
  };


  const handleNext = () => {
    if (ballot.length === 0) return;
    const pos = ballot[currentStep];
    const isSel =
      selections[pos.position_id] !== undefined &&
      selections[pos.position_id] !== null;
    const isAbst = abstentions[pos.position_id] === true;
    if (!isSel && !isAbst) {
      Alert.alert(
        "Selection Required",
        "Please select a candidate or choose to abstain for this position.",
      );
      return;
    }
    if (currentStep < ballot.length - 1) setCurrentStep(currentStep + 1);
  };

  const handlePrevious = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  // ============================================================
  // Review — awaits location before opening the modal
  // ============================================================
  const handleReviewVotes = async () => {
    if (ballot.length === 0) return;
    const pos = ballot[currentStep];
    const isSel =
      selections[pos.position_id] !== undefined &&
      selections[pos.position_id] !== null;
    const isAbst = abstentions[pos.position_id] === true;
    if (!isSel && !isAbst) {
      Alert.alert(
        "Selection Required",
        "Please complete the current position before reviewing.",
      );
      return;
    }

    // ✅ Try to get location before opening review (5s budget)
    if (!voteLocation) {
      await prefetchLocation();
    }

    setShowConfirmModal(true);
  };

  const buildVotePayload = () => {
    return ballot.map((pos) => {
      const isAbstained = abstentions[pos.position_id] === true;
      const candId = selections[pos.position_id];
      return {
        position_id: parseInt(pos.position_id, 10),
        candidate_id:
          isAbstained || candId == null ? null : parseInt(candId, 10),
        abstained: isAbstained,
      };
    });
  };

  // ============================================================
  // STEP 4: OTP
  // ============================================================
  const openOtpModal = async () => {
    setShowConfirmModal(false);
    setOtpError("");
    setOtpCode("");
    setVerifiedOtpToken(null);
    setShowOtpModal(true);

    // Final attempt at location if still missing
    if (!voteLocation) {
      prefetchLocation();
    }

    await sendOtp();
  };

  const sendOtp = async () => {
    if (otpSending || otpResendCooldown > 0) return;
    setOtpSending(true);
    setOtpError("");

    if (typeof voteAPI.requestVoteOtp !== "function") {
      console.error(
        "[request-otp] voteAPI.requestVoteOtp is missing. " +
          "Check src/api/votes.js and restart Metro with `npx expo start -c`.",
      );
      setOtpError("App is out of date. Please restart the app.");
      setOtpSending(false);
      return;
    }

    try {
      const res = await voteAPI.requestVoteOtp(electionId);
      console.log("[request-otp] success:", res?.data);
      setOtpResendCooldown(60);
      setVerifiedOtpToken(null);
      setCastVoteError(null);
    } catch (e) {
      console.log("[request-otp] failed:", {
        status: e.response?.status,
        data: e.response?.data,
        message: e.message,
      });
      const retry = e.response?.data?.retry_after;
      const msg =
        e.response?.data?.message ||
        (retry
          ? `Please wait ${retry}s before requesting another code.`
          : "Could not send verification code.");
      setOtpError(msg);
      if (retry) setOtpResendCooldown(retry);
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmitVotes = () => {

    const payload = buildVotePayload();
    const votedCount = payload.filter((v) => !v.abstained).length;

    if (votedCount === 0) {
      Alert.alert(
        "No Votes Cast",
        "You have abstained from every position. Would you like to submit anyway?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Submit", onPress: () => openOtpModal() },
        ],
      );
      return;
    }

    openOtpModal();
  };

  // ============================================================
  // OTP verification — no closing on failure
  // ============================================================
  const handleVerifyOtp = async () => {
    const code = otpCode.trim();

    if (code.length !== 6) {
      setOtpError("Please enter the complete 6-digit code.");
      return;
    }

    if (otpVerifying || isCasting || submitInFlightRef.current) return;

    // Code was already verified but the submit failed -> retry with same token
    if (verifiedOtpToken) {
      setCastVoteError(null);
      submitInFlightRef.current = true;
      submitVotes(buildVotePayload(), verifiedOtpToken);
      return;
    }

    setOtpVerifying(true);
    setOtpError("");

    try {
      console.log("[verify-otp] sending:", { electionId, code });

      const res = await voteAPI.verifyVoteOtp(electionId, code);

      console.log("[verify-otp] response:", {
        status: res?.status,
        data: res?.data,
      });

      const payload = res?.data || {};

      if (payload.success === false) {
        const errMsg =
          payload.message ||
          payload.errors?.code?.[0] ||
          "Invalid or expired verification code.";
        setOtpError(errMsg);
        return;
      }

      const token = payload.token;
      if (!token) {
        setOtpError(
          payload.message || "Server did not return a verification token.",
        );
        return;
      }

      // ---- SUCCESS: code verified -> submit the votes right away ----
      setVerifiedOtpToken(token);
      setCastVoteError(null);
      submitInFlightRef.current = true;
      submitVotes(buildVotePayload(), token);
    } catch (e) {
      console.log("[verify-otp] failed:", {
        status: e.response?.status,
        data: e.response?.data,
        message: e.message,
      });

      const data = e.response?.data;
      const errMsg =
        data?.message ||
        data?.errors?.code?.[0] ||
        e.message ||
        "Invalid or expired code. Please try again.";

      setOtpError(errMsg);
    } finally {
      setOtpVerifying(false);
    }
  };

  const submitVotes = (votes, token) => {
    console.log("[cast-vote] submitting:", {
      electionId,
      votes,
      hasToken: !!token,
      hasLocation: !!voteLocation,
      location: voteLocation,
    });
    setCastVoteError(null);

    castVote(
      {
        electionId,
        votes,
        otpToken: token,
        location: voteLocation || undefined,
      },
      {
        onSuccess: (data) => {
          console.log("[cast-vote] success:", data);
          submitInFlightRef.current = false;
          setReceiptCode(
            data.receipt_code || data?.receipt?.receipt_code || "",
          );
          isVotingCompleteRef.current = true;

          setShowOtpModal(false);
          setVerifiedOtpToken(null);
          setCastVoteError(null);

          setShowSuccessModal(true);
          refetchVoteStatus();
        },
        onError: async (err) => {
          submitInFlightRef.current = false;
          const status = err.response?.status;
          const message = err.response?.data?.message || err.message;
          console.log("[cast-vote] failed:", { status, message });

          const wasCommitted =
            status === 500 ||
            status === undefined ||
            message?.includes("timeout");

          if (wasCommitted) {
            try {
              console.log("[cast-vote] checking if vote was committed…");
              const res = await voteAPI.getReceipt(electionId);
              const receipt = res.data?.receipt;
              const code =
                receipt?.receipt_code || res.data?.receipt_code || "";

              if (code) {
                console.log("[cast-vote] recovered receipt:", code);
                setReceiptCode(code);
                isVotingCompleteRef.current = true;
                setShowOtpModal(false);
                setVerifiedOtpToken(null);
                setShowSuccessModal(true);
                refetchVoteStatus();
                return;
              }
            } catch (probeErr) {
              console.log(
                "[cast-vote] receipt probe failed:",
                probeErr?.message,
              );
            }
          }

          setCastVoteError(
            (message || "Failed to cast vote.") + " Tap the button to retry.",
          );
        },
      },
    );
  };

  const getSelectedCandidate = (positionId) => {
    const candId = selections[positionId];
    if (!candId) return null;
    const pos = ballot.find((p) => p.position_id === positionId);
    return pos?.candidates.find((c) => c.candidate_id === candId) || null;
  };

  const isLastStep = ballot.length > 0 && currentStep === ballot.length - 1;
  const currentPosition = ballot[currentStep];
  const allSelectionsComplete =
    ballot.length > 0 &&
    ballot.every((pos) => {
      const isSel =
        selections[pos.position_id] !== undefined &&
        selections[pos.position_id] !== null;
      const isAbst = abstentions[pos.position_id] === true;
      return isSel || isAbst;
    });
  const canReview = allSelectionsComplete;
  const isLoading = electionLoading || ballotLoading || loading;

  // ============================================================
  // Early screens
  // ============================================================
  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
        <Text className="text-gray-500 text-sm mt-4">
          Loading election data...
        </Text>
      </View>
    );
  }

  if (hasVoted) {
    return (
      <View className="flex-1 items-center justify-center p-6 bg-gray-50">
        <ScaleIn>
          <View className="bg-white rounded-2xl p-8 items-center shadow-lg w-full max-w-sm">
            <View className="w-20 h-20 rounded-full bg-green-100 items-center justify-center mb-4">
              <Ionicons
                name="checkmark-circle"
                size={50}
                color={COLORS.success}
              />
            </View>
            <Text className="text-xl font-bold text-gray-800 text-center">
              Already Voted
            </Text>
            <Text className="text-gray-500 text-center mt-2">
              You have already cast your vote in this election.
            </Text>
            <TouchableOpacity
              className="bg-primary-600 rounded-xl px-6 py-3 mt-6 w-full"
              style={{ backgroundColor: getPrimaryColor() }}
              onPress={() => navigation.goBack()}
            >
              <Text className="text-white text-center font-semibold">
                Go Back
              </Text>
            </TouchableOpacity>
          </View>
        </ScaleIn>
      </View>
    );
  }

  if (noLocalFace) {
    return (
      <View className="flex-1 items-center justify-center p-6 bg-gray-50">
        <View className="bg-white rounded-2xl p-8 items-center shadow-lg w-full max-w-sm">
          <View className="w-20 h-20 rounded-full bg-yellow-100 items-center justify-center mb-4">
            <Ionicons name="scan-outline" size={50} color={COLORS.warning} />
          </View>
          <Text className="text-xl font-bold text-gray-800 text-center">
            Face Not Registered
          </Text>
          <Text className="text-gray-500 text-center mt-2">
            You need to register your face on this device before voting.
          </Text>
          <TouchableOpacity
            className="bg-primary-600 rounded-xl px-6 py-3 mt-6 w-full"
            style={{ backgroundColor: getPrimaryColor() }}
            onPress={() =>
              navigation.navigate("FaceRegistration", {
                fromScreen: "Voting",
              })
            }
          >
            <Text className="text-white text-center font-semibold">
              Register Face
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="bg-gray-200 rounded-xl px-6 py-3 mt-3 w-full"
            onPress={() => navigation.goBack()}
          >
            <Text className="text-gray-700 text-center font-semibold">
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!faceVerified) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
        <Text className="text-gray-500 text-sm mt-4">
          Verifying your identity…
        </Text>
      </View>
    );
  }

  if (ballot.length === 0) {
    return (
      <View className="flex-1 items-center justify-center p-6 bg-gray-50">
        <View className="bg-white rounded-2xl p-8 items-center shadow-lg w-full max-w-sm">
          <View className="w-20 h-20 rounded-full bg-yellow-100 items-center justify-center mb-4">
            <Ionicons name="alert-circle" size={50} color={COLORS.warning} />
          </View>
          <Text className="text-xl font-bold text-gray-800 text-center">
            No Ballot Available
          </Text>
          <TouchableOpacity
            className="bg-gray-300 rounded-xl px-6 py-3 mt-6 w-full"
            onPress={() => navigation.goBack()}
          >
            <Text className="text-gray-700 text-center font-semibold">
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ============================================================
  // Main render
  // ============================================================
  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View
        className="pt-5 pb-4 px-4"
        style={{ backgroundColor: getPrimaryColor() }}
      >
        <View className="flex-row justify-between items-center mb-4">
          <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
            <Ionicons
              name="arrow-back"
              size={24}
              color={COLORS.secondary[500]}
            />
          </TouchableOpacity>
          <Text className="text-white text-lg font-semibold">
            Cast Your Vote
          </Text>
          <View className="w-8" />
        </View>

        <Text className="text-primary-100 text-sm text-center">
          {election?.title}
        </Text>

        <View className="mt-4">
          <View className="flex-row justify-between mb-2">
            <Text className="text-primary-100 text-xs">
              Step {currentStep + 1} of {ballot.length}
            </Text>
            <Text className="text-primary-100 text-xs">
              {Math.round(((currentStep + 1) / ballot.length) * 100)}%
            </Text>
          </View>
          <ProgressBar progress={progressAnim} />
        </View>
      </View>

      {/* Content */}
      <Animated.ScrollView
        className="flex-1 p-4"
        showsVerticalScrollIndicator={false}
        style={{ opacity: fadeAnim }}
      >
        {currentPosition && (
          <View
            className="bg-white rounded-2xl overflow-hidden"
            style={SHADOWS.lg}
          >
            <View
              className="p-4"
              style={{ backgroundColor: getPrimaryColor() }}
            >
              <Text className="text-secondary-500 text-xs font-semibold uppercase tracking-wide">
                {currentPosition.category || "Position"}
              </Text>
              <Text className="text-white text-xl font-bold mt-1">
                {currentPosition.title}
              </Text>
              <Text className="text-primary-200 text-xs mt-1">
                Please choose a candidate or abstain
              </Text>
            </View>

            <View className="p-4">
              {currentPosition.candidates &&
              currentPosition.candidates.length > 0 ? (
                <>
                  {currentPosition.candidates.map((candidate, idx) => (
                    <CandidateOption
                      key={candidate.candidate_id || idx}
                      candidate={candidate}
                      isSelected={
                        selections[currentPosition.position_id] ===
                        candidate.candidate_id
                      }
                      isAbstain={false}
                      onSelect={() =>
                        handleSelectCandidate(
                          currentPosition.position_id,
                          candidate.candidate_id,
                        )
                      }
                      index={idx}
                    />
                  ))}

                  <CandidateOption
                    key="abstain"
                    candidate={null}
                    isSelected={
                      abstentions[currentPosition.position_id] === true
                    }
                    isAbstain={true}
                    onSelect={() => handleAbstain(currentPosition.position_id)}
                    index={currentPosition.candidates.length}
                  />
                </>
              ) : (
                <View className="items-center py-8">
                  <Text className="text-gray-500">
                    No candidates available for this position
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </Animated.ScrollView>

      {/* Navigation */}
      <View
        className="flex-row p-4 bg-white border-t border-gray-200"
        style={SHADOWS.md}
      >
        <TouchableOpacity
          className={`flex-1 py-3 rounded-xl mr-2 ${
            currentStep === 0 ? "bg-gray-300" : "bg-gray-600"
          }`}
          onPress={handlePrevious}
          disabled={currentStep === 0}
        >
          <Text className="text-white text-center font-semibold">Previous</Text>
        </TouchableOpacity>

        {!isLastStep ? (
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl ml-2"
            style={{
              backgroundColor:
                hasSelectedForCurrentPosition
                  ? getPrimaryColor()
                  : COLORS.neutral[400],
            }}
            onPress={handleNext}
            disabled={!hasSelectedForCurrentPosition}
          >
            <Text className="text-white text-center font-semibold">
              {!hasSelectedForCurrentPosition ? "Select or Abstain" : "Next"}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl ml-2"
            style={{
              backgroundColor: canReview ? COLORS.success : COLORS.neutral[400],
            }}
            onPress={handleReviewVotes}
            disabled={!canReview}
          >
            <Text className="text-white text-center font-semibold">
              {!allSelectionsComplete
                ? "Complete All Positions"
                : "📋 Review Votes"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ===== Review + submit trigger ===== */}
      <Modal
        visible={showConfirmModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowConfirmModal(false)}
      >
        {/* SafeAreaProvider is required inside <Modal>: it renders in its own
            window, so insets from the parent screen don't reach it. */}
        <SafeAreaProvider>
          <View className="flex-1 bg-black/50 justify-end">
            {/* The white sheet IS the SafeAreaView, so the white background
                extends behind the Android nav buttons and the action buttons
                sit above them. */}
            <SafeAreaView
              edges={["bottom"]}
              style={{
                backgroundColor: "#ffffff",
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                maxHeight: "80%",
              }}
            >
              <View className="p-6">
                <View className="items-center mb-4">
                  <View className="w-16 h-16 bg-yellow-100 rounded-full items-center justify-center">
                    <Ionicons
                      name="alert-circle"
                      size={32}
                      color={COLORS.warning}
                    />
                  </View>
                  <Text className="text-xl font-bold text-gray-800 mt-3">
                    Review Your Votes
                  </Text>
                  <Text className="text-gray-500 text-center mt-1">
                    Please review your selections before submitting
                  </Text>
                </View>

                {/* Location block with retry */}
                {voteLocation ? (
                  <View className="bg-green-50 border border-green-200 rounded-xl p-3 mb-3 flex-row items-center">
                    <Ionicons
                      name="location"
                      size={18}
                      color={COLORS.success}
                    />
                    <View className="flex-1 ml-2">
                      <Text className="text-xs font-semibold text-green-800">
                        Location captured
                      </Text>
                      <Text className="text-[11px] text-green-700 mt-0.5">
                        {voteLocation.latitude.toFixed(5)},{" "}
                        {voteLocation.longitude.toFixed(5)}
                        {voteLocation.accuracy != null
                          ? `  (±${Math.round(voteLocation.accuracy)} m)`
                          : ""}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 mb-3">
                    <View className="flex-row items-center">
                      <Ionicons
                        name="location-outline"
                        size={18}
                        color={COLORS.warning}
                      />
                      <Text className="text-xs font-semibold text-yellow-800 ml-2 flex-1">
                        {locationLoading
                          ? "Getting your location…"
                          : "Location not available"}
                      </Text>
                    </View>
                    <Text className="text-[11px] text-yellow-700 mt-1">
                      Vote will still be recorded without location.
                    </Text>
                    {!locationLoading && (
                      <TouchableOpacity
                        onPress={handleRetryLocation}
                        className="mt-2 bg-yellow-200 rounded-lg px-3 py-1.5 self-start flex-row items-center"
                      >
                        <Ionicons
                          name="refresh"
                          size={12}
                          color={COLORS.warning}
                        />
                        <Text className="text-xs font-semibold text-yellow-900 ml-1">
                          Retry location
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <ScrollView className="max-h-96">
                  {ballot.map((position, idx) => {
                    const candidate = getSelectedCandidate(
                      position.position_id,
                    );
                    const isAbstained =
                      abstentions[position.position_id] === true;
                    return (
                      <ReviewItem
                        key={idx}
                        position={position}
                        candidate={candidate}
                        isAbstain={isAbstained}
                        isLast={idx === ballot.length - 1}
                      />
                    );
                  })}
                </ScrollView>

                <View className="flex-row space-x-3 mt-6">
                  <TouchableOpacity
                    className="flex-1 bg-gray-300 rounded-xl py-3"
                    onPress={() => setShowConfirmModal(false)}
                  >
                    <Text className="text-gray-700 text-center font-semibold">
                      Go Back
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="flex-1 rounded-xl py-3"
                    style={{ backgroundColor: COLORS.success }}
                    onPress={handleSubmitVotes}
                    disabled={isCasting}
                  >
                    {isCasting ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text className="text-white text-center font-semibold">
                        Continue → Verify Code
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </SafeAreaView>
          </View>
        </SafeAreaProvider>
      </Modal>

      {/* ===== Step 4: OTP ===== */}
      <Modal
        visible={showOtpModal}
        animationType="fade"
        transparent
        onRequestClose={() => !(otpVerifying || isCasting) && setShowOtpModal(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center p-6">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <View className="items-center mb-4">
              <View className="w-16 h-16 bg-blue-100 rounded-full items-center justify-center">
                <Ionicons
                  name="shield-checkmark"
                  size={32}
                  color={getPrimaryColor()}
                />
              </View>
              <Text className="text-xl font-bold text-gray-800 mt-3">
                Verify Your Vote
              </Text>
              <Text className="text-gray-500 text-center text-sm mt-1">
                We sent a 6-digit code to your email. Enter it to submit your votes.
              </Text>
            </View>

            <TextInput
              value={otpCode}
              onChangeText={(t) => {
                setOtpCode(t.replace(/[^0-9]/g, "").slice(0, 6));
                if (otpError) setOtpError("");
              }}
              placeholder="000000"
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
              editable={!(otpVerifying || isCasting)}
              style={{
                borderWidth: 2,
                borderColor: otpError || castVoteError ? "#ef4444" : "#e5e7eb",
                borderRadius: 12,
                paddingVertical: 14,
                textAlign: "center",
                fontSize: 24,
                letterSpacing: 8,
                fontWeight: "700",
                color: "#111827",
              }}
            />

            {otpError || castVoteError ? (
              <Text className="text-red-500 text-xs mt-2 text-center">
                {otpError || castVoteError}
              </Text>
            ) : null}

            <TouchableOpacity
              className="rounded-xl py-3 mt-5"
              style={{
                backgroundColor: otpVerifying || isCasting
                  ? COLORS.neutral[400]
                  : getPrimaryColor(),
              }}
              onPress={handleVerifyOtp}
              disabled={otpVerifying || isCasting || otpCode.length !== 6}
            >
              {otpVerifying || isCasting ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white text-center font-semibold">
                  {verifiedOtpToken ? "Retry Submit Vote" : "Verify & Submit Vote"}
                </Text>
              )}
            </TouchableOpacity>

            <View className="flex-row justify-center items-center mt-4">
              <Text className="text-gray-500 text-xs">Didn't receive it?</Text>
              <TouchableOpacity
                onPress={sendOtp}
                disabled={otpSending || otpResendCooldown > 0}
                className="ml-2"
              >
                <Text
                  className={`text-xs font-semibold ${
                    otpResendCooldown > 0 ? "text-gray-400" : "text-blue-600"
                  }`}
                >
                  {otpSending
                    ? "Sending…"
                    : otpResendCooldown > 0
                      ? `Resend in ${otpResendCooldown}s`
                      : "Resend code"}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => !(otpVerifying || isCasting) && setShowOtpModal(false)}
              className="mt-3"
              disabled={otpVerifying || isCasting}
            >
              <Text className="text-gray-500 text-center text-sm">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ===== Final receipt ===== */}
      <Modal
        visible={showSuccessModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => {
          setShowSuccessModal(false);
          navigation.navigate("LiveResults", { id: electionId });
        }}
      >
        <View className="flex-1 bg-black/70 justify-center items-center p-6">
          <ScaleIn>
            <View className="bg-white rounded-2xl p-6 w-full max-w-sm items-center">
              <View className="w-20 h-20 rounded-full bg-green-100 items-center justify-center mb-4">
                <Ionicons
                  name="checkmark-circle"
                  size={48}
                  color={COLORS.success}
                />
              </View>
              <Text className="text-2xl font-bold text-gray-800 text-center">
                Vote Cast Successfully!
              </Text>
              <Text className="text-gray-500 text-center mt-2">
                Your vote has been recorded securely.
              </Text>

              <Pulse>
                <View className="bg-gray-100 rounded-xl p-3 mt-4 w-full">
                  <Text className="text-xs text-gray-500 text-center">
                    Receipt Code
                  </Text>
                  <Text className="text-sm font-mono font-bold text-gray-800 text-center mt-1">
                    {receiptCode}
                  </Text>
                </View>
              </Pulse>

              {voteLocation && (
                <View className="flex-row items-center justify-center mt-3">
                  <Ionicons name="location" size={12} color={COLORS.success} />
                  <Text className="text-[10px] text-gray-500 ml-1">
                    Recorded at {voteLocation.latitude.toFixed(4)},{" "}
                    {voteLocation.longitude.toFixed(4)}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                className="bg-primary-600 rounded-xl px-6 py-3 mt-6 w-full"
                style={{ backgroundColor: getPrimaryColor() }}
                onPress={() => {
                  setShowSuccessModal(false);
                  navigation.navigate("LiveResults", { id: electionId });
                }}
              >
                <Text className="text-white text-center font-semibold">
                  View Results
                </Text>
              </TouchableOpacity>
            </View>
          </ScaleIn>
        </View>
      </Modal>
    </View>
  );
};

export default VotingScreen;