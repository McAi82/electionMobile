// src/screens/elections/ElectionDetailsScreen.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Animated,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../contexts/AuthContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { getUserPhotoUrl } from "../../utils/photo";
import {
  FadeInUp,
  FadeInLeft,
  ScaleIn,
} from "../../components/common/Animations";
import { getBaseUrl } from "../../config/api";
import { useElectionWithResults } from "../../hooks/useElections";
import { useCandidates } from "../../hooks/useCandidates";
import { useVoteStatus } from "../../hooks/useVotes";

// ============================================================
// ✅ SBO course header colors (same as ElectionsListScreen)
// ============================================================
const SBO_COURSE_COLORS = {
  BSIT: "#880e4f", // Maroon
  BSBA: "#fdd835", // Yellow
  BEED: "#1a237e", // Blue
};

const SBO_COURSE_NAMES = {
  BSIT: "IT SBO",
  BSBA: "Business SBO",
  BEED: "Education SBO",
};

// Course code is detected from the election title.
const getSboCourseCode = (title) => {
  const t = (title || "").toLowerCase();
  if (t.includes("bsit")) return "BSIT";
  if (t.includes("bsba")) return "BSBA";
  if (t.includes("beed")) return "BEED";
  return null;
};

// Used for CSG / any election that isn't a course SBO (no ThemeContext).
const DEFAULT_ELECTION_COLOR = "#37474f"; // blue-grey

// ✅ One palette per election, derived from its course. Used for the header,
//    buttons, icons and accents across the whole screen.
//    color   = main brand color (backgrounds)
//    text    = readable text/icon color ON that color
//    accent  = softer variant of `text`
//    onWhite = version of the color that stays readable on white cards
const getCoursePalette = (election) => {
  const code =
    election?.election_type === "SBO"
      ? getSboCourseCode(election?.title)
      : null;
  const color = code ? SBO_COURSE_COLORS[code] : DEFAULT_ELECTION_COLOR;
  const onLight = code === "BSBA"; // yellow needs dark text
  return {
    code,
    color,
    text: onLight ? "#1f2937" : "#ffffff",
    accent: onLight ? "rgba(31,41,55,0.7)" : "rgba(255,255,255,0.8)",
    onWhite: onLight ? "#b58900" : color,
    tint: onLight ? "#fdd83533" : `${color}1a`,
  };
};

// ============================================================
// ✅ Helpers
// ============================================================
const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${getBaseUrl()}${path}`;
};

const getCourseDisplay = (user) => {
  if (!user) return "";
  if (user.course && typeof user.course === "object") {
    return user.course.course_code || user.course.course_name || "";
  }
  if (typeof user.course === "string") return user.course;
  return "";
};

const safeDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
};

const formatDate = (value) => {
  const d = safeDate(value);
  return d ? d.toLocaleDateString() : "—";
};

const formatTime = (value) => {
  const d = safeDate(value);
  return d ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
};

// ============================================================
// ✅ Candidate Item
// ============================================================
const CandidateItem = ({ candidate, onPress, index, palette }) => {
  const profilePhoto =
  getUserPhotoUrl(candidate.user) || getImageUrl(candidate.photo_url);
  const courseDisplay = getCourseDisplay(candidate.user);
  const initials =
    `${candidate.user?.first_name?.[0] || ""}${candidate.user?.last_name?.[0] || ""}`.toUpperCase() ||
    "?";

  return (
    <FadeInUp delay={index * 50}>
      <TouchableOpacity
        className="flex-row items-center py-3 border-b border-gray-100 last:border-0"
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View className="w-12 h-12 rounded-full bg-gray-200 items-center justify-center overflow-hidden">
          {profilePhoto ? (
            <Image source={{ uri: profilePhoto }} className="w-full h-full" />
          ) : (
            <View
              className="w-full h-full items-center justify-center"
              style={{ backgroundColor: palette.color }}
            >
              <Text
                className="font-bold text-sm"
                style={{ color: palette.text }}
              >
                {initials}
              </Text>
            </View>
          )}
        </View>
        <View className="flex-1 ml-3">
          <Text className="font-semibold text-gray-800">
            {candidate.user?.first_name} {candidate.user?.last_name}
          </Text>
          {candidate.partylist?.name && (
            <View className="flex-row items-center mt-0.5">
              <Ionicons
                name="flag-outline"
                size={10}
                color={COLORS.neutral[500]}
              />
              <Text className="text-gray-500 text-[10px] ml-1">
                {candidate.partylist.name}
              </Text>
            </View>
          )}
          <View className="flex-row mt-1">
            <Text className="text-gray-400 text-[10px]">
              {courseDisplay}
              {courseDisplay && candidate.user?.year_level ? " • " : ""}
              {candidate.user?.year_level
                ? `Year ${candidate.user.year_level}`
                : ""}
            </Text>
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={COLORS.neutral[400]}
        />
      </TouchableOpacity>
    </FadeInUp>
  );
};

// ============================================================
// ✅ Position Section
// ============================================================
const PositionSection = ({
  category,
  positions,
  onCandidatePress,
  palette,
}) => {
  return (
    <View className="mb-6">
      <FadeInLeft delay={100}>
        <View className="flex-row items-center mb-3">
          <View
            className="w-1 h-6 rounded-full mr-2"
            style={{ backgroundColor: palette.color }}
          />
          <Text className="text-lg font-bold text-gray-800">{category}</Text>
        </View>
      </FadeInLeft>

      {Object.entries(positions).map(([positionTitle, positionCandidates]) => (
        <View
          key={positionTitle}
          className="bg-white rounded-xl p-4 mb-3"
          style={SHADOWS.md}
        >
          <View className="flex-row items-center mb-3">
            <View
              className="w-8 h-8 rounded-full items-center justify-center mr-2"
              style={{ backgroundColor: palette.tint }}
            >
              <Ionicons
                name="medal-outline"
                size={16}
                color={palette.onWhite}
              />
            </View>
            <Text className="font-bold text-gray-800 text-base flex-1">
              {positionTitle}
            </Text>
            <View className="bg-gray-100 rounded-full px-2 py-0.5">
              <Text className="text-[10px] text-gray-600">
                {positionCandidates.length}
              </Text>
            </View>
          </View>
          {positionCandidates.map((candidate, cIdx) => (
            <CandidateItem
              key={candidate.candidate_id || `${positionTitle}-${cIdx}`}
              candidate={candidate}
              onPress={() => onCandidatePress(candidate.candidate_id)}
              index={cIdx}
              palette={palette}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

// ============================================================
// ✅ Main Component
// ============================================================
const ElectionDetailsScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();

  // ✅ Accept both `id` (from list) and `electionId` (from other screens)
  const electionId = route.params?.id ?? route.params?.electionId;

  const fadeAnim = useRef(new Animated.Value(0)).current;

  // ============================================================
  // ✅ Data fetching
  // ============================================================
  const {
    data: election,
    isLoading: electionLoading,
    isError: electionError,
    refetch: refetchElection,
  } = useElectionWithResults(electionId, { enabled: !!electionId });

  const {
    data: candidatesData,
    isLoading: candidatesLoading,
    refetch: refetchCandidates,
  } = useCandidates(electionId, { enabled: !!electionId });

  const {
    data: voteStatus,
    isLoading: voteStatusLoading,
    refetch: refetchVoteStatus,
  } = useVoteStatus(electionId, { enabled: !!electionId });

  // ✅ Normalize candidates to an array
  const candidates = useMemo(() => {
    if (Array.isArray(candidatesData)) return candidatesData;
    if (Array.isArray(candidatesData?.candidates))
      return candidatesData.candidates;
    if (Array.isArray(candidatesData?.data)) return candidatesData.data;
    return [];
  }, [candidatesData]);

  // ✅ Build grouped candidates from `candidates` (memoized, no state)
  const groupedCandidates = useMemo(() => {
    if (candidates.length === 0) return {};
    const grouped = {};
    candidates.forEach((candidate) => {
      const category = candidate.position?.category || "Other";
      const positionTitle = candidate.position?.title || "Unknown Position";
      if (!grouped[category]) grouped[category] = {};
      if (!grouped[category][positionTitle]) {
        grouped[category][positionTitle] = [];
      }
      grouped[category][positionTitle].push(candidate);
    });
    return grouped;
  }, [candidates]);

  const groupedEmpty = Object.keys(groupedCandidates).length === 0;

  // ============================================================
  // ✅ Status + permission flags (computed safely)
  // ============================================================
  // ✅ Course-based colors for the whole screen (no ThemeContext)
  const palette = getCoursePalette(election);

  const status = useMemo(() => {
    if (!election || !election.voting_start || !election.voting_end) {
      return {
        label: "Loading",
        color: COLORS.neutral[500],
        icon: "time-outline",
        key: "loading",
      };
    }
    const now = new Date();
    const start = safeDate(election.voting_start);
    const end = safeDate(election.voting_end);

    if (!start || !end) {
      return {
        label: "Unknown",
        color: COLORS.neutral[500],
        icon: "help-circle-outline",
        key: "unknown",
      };
    }

    if (now < start)
      return {
        label: "Upcoming",
        color: COLORS.warning,
        icon: "time-outline",
        key: "upcoming",
      };
    if (now > end)
      return {
        label: "Ended",
        color: COLORS.neutral[500],
        icon: "checkmark-done-outline",
        key: "ended",
      };
    return {
      label: "Ongoing",
      color: COLORS.success,
      icon: "radio-button-on-outline",
      key: "ongoing",
    };
  }, [election]);

  // ✅ Robust vote status checks
  const hasVoted = voteStatus?.has_voted === true;
  const isRegistered = voteStatus?.is_registered === true;
  const isEligible = voteStatus?.is_eligible !== false; // default to true when unknown
  const isLoadingVoteStatus = voteStatusLoading && !!electionId;

  // ✅ Candidates cannot vote in the same election they're running in
  const isCandidateInThisElection = useMemo(() => {
    if (!user || !candidates.length) return false;
    return candidates.some(
      (c) => Number(c.user_id) === Number(user.user_id),
    );
  }, [candidates, user]);

  // ✅ Only allow voting when ALL conditions are met
  const canVote =
    status.key === "ongoing" &&
    isRegistered &&
    isEligible &&
    !hasVoted &&
    !isCandidateInThisElection &&
    user?.role !== "admin" &&
    user?.role !== "comelec";

  // ============================================================
  // ✅ Animations
  // ============================================================
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  // ============================================================
  // ✅ Refresh all data
  // ============================================================
  const refreshData = () => {
    refetchElection();
    refetchCandidates();
    refetchVoteStatus();
  };

  // ============================================================
  // ✅ Invalid route guard
  // ============================================================
  useEffect(() => {
    if (!electionId) {
      Alert.alert("Error", "No election selected.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    }
  }, [electionId]);

  // ============================================================
  // ✅ Loading state
  // ============================================================
  const isLoading =
    electionLoading || candidatesLoading || isLoadingVoteStatus;

  if (isLoading && !election) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={palette.onWhite} />
        <Text className="text-gray-500 text-sm mt-4">
          Loading election details...
        </Text>
      </View>
    );
  }

  // ============================================================
  // ✅ Error / not found
  // ============================================================
  if (electionError || !election) {
    return (
      <View className="flex-1 items-center justify-center p-6 bg-gray-50">
        <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
          <Ionicons
            name="alert-circle-outline"
            size={48}
            color={COLORS.neutral[400]}
          />
        </View>
        <Text className="text-gray-700 font-semibold text-lg text-center">
          Election not found
        </Text>
        <Text className="text-gray-400 text-sm text-center mt-2">
          The election you're looking for may have been removed or the link is
          invalid.
        </Text>
        <View className="flex-row mt-6 space-x-3">
          <TouchableOpacity
            className="rounded-full px-6 py-2"
            style={{ backgroundColor: palette.color }}
            onPress={refreshData}
          >
            <Text
              className="font-semibold"
              style={{ color: palette.text }}
            >
              Retry
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="bg-gray-200 rounded-full px-6 py-2"
            onPress={() => navigation.goBack()}
          >
            <Text className="text-gray-700 font-semibold">Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ✅ Header uses the course palette (same as the elections list cards).
  const courseCode = palette.code;
  const headerBg = palette.color;
  const headerText = palette.text;
  const headerAccent = palette.accent;

  const headerYear = (() => {
    const d = new Date(election?.voting_start);
    return isNaN(d.getTime()) ? null : d.getFullYear();
  })();
  const headerLabel =
    (courseCode
      ? SBO_COURSE_NAMES[courseCode]
      : election?.election_type || "Election") +
    (headerYear ? `  •  ${headerYear}` : "");

  // ============================================================
  // ✅ Main render
  // ============================================================
  return (
    <Animated.ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
      style={{ opacity: fadeAnim }}
    >
      {/* ---------- Header ---------- */}
      <View
        className="pt-5 pb-6 px-4"
        style={{ backgroundColor: headerBg }}
      >
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
            <Ionicons
              name="arrow-back"
              size={24}
              color={headerText}
            />
          </TouchableOpacity>
          <Text
            className="text-white text-lg font-bold flex-1 text-center"
            numberOfLines={1}
            style={{ color: headerText }}
          >
            {election?.title?.length > 20
              ? election.title.substring(0, 20) + "..."
              : election?.title || "Election"}
          </Text>
          <TouchableOpacity className="p-1" onPress={refreshData}>
            <Ionicons
              name="refresh-outline"
              size={20}
              color={headerText}
            />
          </TouchableOpacity>
        </View>

        <ScaleIn>
          <View className="flex-row items-center justify-between mt-4">
            <View className="flex-1">
              <Text
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: headerAccent }}
              >
                {headerLabel}
              </Text>
              <Text
                className="text-xl font-bold mt-1"
                style={{ color: headerText }}
              >
                {election?.title || "Untitled Election"}
              </Text>
            </View>
            <View
              className="px-3 py-1 rounded-full"
              style={{ backgroundColor: "rgba(255,255,255,0.92)" }}
            >
              <View className="flex-row items-center">
                <Ionicons name={status.icon} size={12} color={status.color} />
                <Text className="text-xs ml-1" style={{ color: status.color }}>
                  {status.label}
                </Text>
              </View>
            </View>
          </View>
        </ScaleIn>

        {election?.description ? (
          <Text
            className="mt-3 leading-5"
            style={{ color: headerText }}
          >
            {election.description}
          </Text>
        ) : null}

        <View className="flex-row items-center mt-4">
          <View className="flex-row items-center mr-4">
            <Ionicons
              name="calendar-outline"
              size={14}
              color={headerAccent}
            />
            <Text
              className="text-xs ml-1"
              style={{ color: headerText }}
            >
              {formatDate(election?.voting_start)}
            </Text>
          </View>
          <View className="flex-row items-center">
            <Ionicons
              name="time-outline"
              size={14}
              color={headerAccent}
            />
            <Text
              className="text-xs ml-1"
              style={{ color: headerText }}
            >
              {formatTime(election?.voting_start)}
            </Text>
          </View>
        </View>
      </View>

      {/* ---------- Already voted banner ---------- */}
      {hasVoted && (
        <View className="mx-4 mt-4 bg-green-50 border border-green-200 rounded-xl p-3 flex-row items-center">
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={COLORS.success}
          />
          <Text className="text-green-700 text-sm ml-2 flex-1">
            You have already voted in this election
          </Text>
        </View>
      )}

      {/* ---------- Not registered banner ---------- */}
      {!isLoadingVoteStatus && !isRegistered && status.key === "ongoing" && (
        <View className="mx-4 mt-4 bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex-row items-center">
          <Ionicons name="warning" size={20} color={COLORS.warning} />
          <Text className="text-yellow-700 text-sm ml-2 flex-1">
            You are not eligible to vote in this election
          </Text>
        </View>
      )}

      {/* ---------- Candidate notice ---------- */}
      {isCandidateInThisElection && (
        <View className="mx-4 mt-4 bg-blue-50 border border-blue-200 rounded-xl p-3 flex-row items-center">
          <Ionicons
            name="information-circle"
            size={20}
            color={COLORS.info || "#3b82f6"}
          />
          <Text className="text-blue-700 text-sm ml-2 flex-1">
            You are a candidate in this election
          </Text>
        </View>
      )}

      {/* ---------- Candidates ---------- */}
      <View className="p-4">
        <Text className="text-lg font-bold text-gray-800 mb-4">
          Candidates
        </Text>

        {candidatesLoading ? (
          <View className="bg-white rounded-xl p-8 items-center" style={SHADOWS.md}>
            <ActivityIndicator size="small" color={palette.onWhite} />
            <Text className="text-gray-500 text-sm mt-3">
              Loading candidates...
            </Text>
          </View>
        ) : groupedEmpty ? (
          <View
            className="bg-white rounded-xl p-8 items-center"
            style={SHADOWS.md}
          >
            <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-3">
              <Ionicons
                name="people-outline"
                size={32}
                color={COLORS.neutral[400]}
              />
            </View>
            <Text className="text-gray-600 font-medium text-center">
              No candidates yet
            </Text>
            <Text className="text-gray-400 text-sm text-center mt-1">
              Candidates will appear once approved
            </Text>
          </View>
        ) : (
          Object.entries(groupedCandidates).map(([category, positions]) => (
            <PositionSection
              key={category}
              category={category}
              positions={positions}
              palette={palette}
              onCandidatePress={(candidateId) => {
                if (!candidateId) return;
                navigation.navigate("CandidateProfile", { id: candidateId });
              }}
            />
          ))
        )}
      </View>

      {/* ---------- Action buttons ---------- */}
      <View className="px-4 pb-8">
        {canVote && (
          <TouchableOpacity
            className="rounded-xl py-4 mb-3 flex-row items-center justify-center"
            style={{ backgroundColor: palette.color }}
            onPress={() =>
              navigation.navigate("Voting", { id: election.election_id })
            }
            activeOpacity={0.8}
          >
            <Ionicons name="checkbox-outline" size={20} color={palette.text} />
            <Text
              className="text-center font-semibold text-base ml-2"
              style={{ color: palette.text }}
            >
              Cast Your Vote
            </Text>
          </TouchableOpacity>
        )}

        {/* Results button — shown for ended and ongoing */}
        {(status.key === "ended" || status.key === "ongoing") && (
          <TouchableOpacity
            className="rounded-xl py-4 flex-row items-center justify-center bg-white"
            style={{ borderWidth: 2, borderColor: palette.onWhite }}
            onPress={() =>
              navigation.navigate("LiveResults", { id: election.election_id })
            }
            activeOpacity={0.8}
          >
            <Ionicons
              name="bar-chart-outline"
              size={20}
              color={palette.onWhite}
            />
            <Text
              className="text-center font-semibold text-base ml-2"
              style={{ color: palette.onWhite }}
            >
              {status.key === "ended"
                ? "View Final Results"
                : "View Live Results"}
            </Text>
          </TouchableOpacity>
        )}

        {/* Upcoming notice */}
        {status.key === "upcoming" && (
          <View className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex-row items-center">
            <Ionicons name="time-outline" size={20} color={COLORS.warning} />
            <Text className="text-amber-700 text-sm ml-2 flex-1">
              Voting opens on {formatDate(election?.voting_start)} at{" "}
              {formatTime(election?.voting_start)}
            </Text>
          </View>
        )}
      </View>
    </Animated.ScrollView>
  );
};

export default ElectionDetailsScreen;