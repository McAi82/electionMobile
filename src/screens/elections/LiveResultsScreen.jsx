// src/screens/elections/LiveResultsScreen.jsx
import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  Modal,
  FlatList,
  Dimensions,
  Clipboard,
  ToastAndroid,
  Image,
} from "react-native";
import { getUserPhotoUrl } from "../../utils/photo";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation } from "@react-navigation/native";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp, ScaleIn, Pulse } from "../../components/common/Animations";
import { useLiveResults } from "../../hooks/useElections";
import { useComments, usePostComment } from "../../hooks/useComments";
import { voteAPI } from "../../api/votes";
import { SafeAreaView } from "react-native-safe-area-context";

const { width, height } = Dimensions.get("window");

// ============================================================
// ✅ Helper: Get Initials from Name
// ============================================================
const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// ============================================================
// ✅ Custom Progress Bar with Gradient
// ============================================================
const GradientProgressBar = ({
  percentage,
  color,
  label,
  showLabel = true,
}) => {
  const [widthAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: percentage,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [percentage]);

  return (
    <View className="mb-3">
      {showLabel && label && (
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-gray-600 text-sm font-medium">{label}</Text>
          <Text className="text-gray-500 text-xs font-bold">
            {percentage.toFixed(1)}%
          </Text>
        </View>
      )}
      <View className="h-3 bg-gray-200 rounded-full overflow-hidden">
        <Animated.View
          className="h-full rounded-full"
          style={{
            width: widthAnim.interpolate({
              inputRange: [0, 100],
              outputRange: ["0%", "100%"],
            }),
            backgroundColor: color || COLORS.primary[600],
          }}
        />
      </View>
    </View>
  );
};

// ============================================================
// ✅ Candidate Result Card
// ============================================================
const CandidateResultCard = ({
  candidate,
  rank,
  totalPositionVotes,
  totalVoters,
  isWinner,
  isFinished,
  onPress,
  index,
  leadMargin,
}) => {
  const { theme } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        delay: index * 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const percentage =
    totalPositionVotes > 0 ? (candidate.votes / totalPositionVotes) * 100 : 0;
  const isLeading = rank === 1 && candidate.votes > 0;

  const getRankColor = () => {
    if (rank === 1) return COLORS.success;
    if (rank === 2) return "#3b82f6";
    if (rank === 3) return "#f59e0b";
    return COLORS.neutral[400];
  };

  const getMedal = () => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  };

  const candidateName = isFinished
    ? candidate.candidate_name
    : `Candidate ${String.fromCharCode(64 + rank)}`;

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ scale: scaleAnim }],
      }}
    >
      <TouchableOpacity
        className={`bg-white rounded-xl p-4 mb-3 border-l-4 ${
          isWinner
            ? "border-green-500"
            : isLeading
              ? "border-blue-500"
              : "border-transparent"
        }`}
        style={SHADOWS.md}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View className="flex-row items-center">
          <View className="mr-3" style={{ width: 48, height: 48 }}>
            <View
              className="w-12 h-12 rounded-full items-center justify-center"
              style={{ backgroundColor: getRankColor() + "1F" }}
            >
              <Text
                className="text-base font-extrabold"
                style={{ color: getRankColor() }}
              >
                {isFinished ? getInitials(candidate.candidate_name) : "?"}
              </Text>
            </View>
            <View
              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full items-center justify-center border-2 border-white"
              style={{ backgroundColor: getRankColor() }}
            >
              <Text className="text-white text-[9px] font-bold">
                {rank <= 3 ? getMedal() : rank}
              </Text>
            </View>
          </View>

          <View className="flex-1">
            <View className="flex-row items-center">
              <Text className="font-bold text-gray-800 text-base flex-1">
                {candidateName}
              </Text>
              {isWinner && isFinished && (
                <View className="bg-green-500 rounded-full px-2 py-0.5 ml-2">
                  <Text className="text-white text-[10px] font-bold">
                    WINNER
                  </Text>
                </View>
              )}
              {isLeading && !isFinished && (
                <View className="bg-blue-500 rounded-full px-2 py-0.5 ml-2">
                  <Text className="text-white text-[10px] font-bold">
                    LEADING
                  </Text>
                </View>
              )}
            </View>

            {isFinished &&
              candidate.partylist &&
              candidate.partylist !== "Independent" && (
                <View className="flex-row items-center mt-0.5">
                  <Ionicons
                    name="flag-outline"
                    size={12}
                    color={COLORS.neutral[400]}
                  />
                  <Text className="text-gray-400 text-xs ml-1">
                    {candidate.partylist}
                  </Text>
                </View>
              )}

            <View className="flex-row items-center mt-1 flex-wrap">
              <View className="bg-primary-50 rounded-full px-2 py-0.5">
                <Text className="text-primary-600 text-xs font-semibold">
                  {candidate.votes} vote{candidate.votes !== 1 ? "s" : ""}
                </Text>
              </View>
              <View className="bg-gray-100 rounded-full px-2 py-0.5 ml-2">
                <Text className="text-gray-500 text-xs">
                  {percentage.toFixed(1)}% of votes
                </Text>
              </View>
              {rank === 1 && leadMargin > 0 && (
                <View className="bg-green-50 rounded-full px-2 py-0.5 ml-2 flex-row items-center">
                  <Ionicons
                    name="trending-up"
                    size={10}
                    color={COLORS.success}
                  />
                  <Text className="text-green-600 text-xs font-semibold ml-0.5">
                    +{leadMargin} ahead
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View className="items-end ml-2">
            <Text className="text-2xl font-bold text-primary-600">
              {candidate.votes}
            </Text>
            <Text className="text-[10px] text-gray-400">votes</Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={COLORS.neutral[400]}
            />
          </View>
        </View>

        <GradientProgressBar
          percentage={percentage}
          color={
            isWinner
              ? COLORS.success
              : isLeading
                ? "#3b82f6"
                : getPrimaryColor()
          }
          showLabel={false}
        />
      </TouchableOpacity>
    </Animated.View>
  );
};

// ============================================================
// ✅ Vote Bar Row
// ============================================================
const VoteBarRow = ({ candidate, rank, maxVotes, isFinished, index }) => {
  const { theme } = useTheme();
  const barAnim = useRef(new Animated.Value(0)).current;
  const votes = candidate.votes || 0;
  const widthPercent = maxVotes > 0 ? (votes / maxVotes) * 100 : 0;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  useEffect(() => {
    Animated.timing(barAnim, {
      toValue: widthPercent,
      duration: 700,
      delay: index * 80,
      useNativeDriver: false,
    }).start();
  }, [widthPercent]);

  const getBarColor = () => {
    if (rank === 0) return COLORS.success;
    if (rank === 1) return "#3b82f6";
    if (rank === 2) return "#f59e0b";
    return getPrimaryColor();
  };

  const label = isFinished
    ? candidate.candidate_name
    : `Candidate ${String.fromCharCode(65 + rank)}`;

  const medal =
    rank === 0 ? "🥇" : rank === 1 ? "🥈" : rank === 2 ? "🥉" : null;

  return (
    <View className="mb-3">
      <View className="flex-row justify-between items-center mb-1">
        <Text
          className="text-xs font-semibold text-gray-700 flex-1 mr-2"
          numberOfLines={1}
        >
          {medal ? `${medal} ` : `#${rank + 1} `}
          {label}
        </Text>
        <Text className="text-xs font-bold text-gray-600">{votes}</Text>
      </View>
      <View className="h-5 bg-gray-200 rounded-full overflow-hidden">
        <Animated.View
          className="h-full rounded-full"
          style={{
            width: barAnim.interpolate({
              inputRange: [0, 100],
              outputRange: ["0%", "100%"],
            }),
            backgroundColor: getBarColor(),
          }}
        />
      </View>
    </View>
  );
};

// ============================================================
// ✅ Vote Comparison Bar Chart
// ============================================================
const VoteBarChart = ({ candidates, isFinished }) => {
  const getPrimaryColor = () => {
    const { theme } = useTheme();
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const sorted = useMemo(
    () => [...candidates].sort((a, b) => (b.votes || 0) - (a.votes || 0)),
    [candidates],
  );
  const maxVotes = Math.max(1, ...sorted.map((c) => c.votes || 0));

  return (
    <View className="bg-gray-50 rounded-xl p-4">
      <View className="flex-row items-center mb-3">
        <Ionicons name="bar-chart" size={14} color={getPrimaryColor()} />
        <Text className="text-[11px] font-bold text-gray-500 ml-1 uppercase tracking-wide">
          Vote Comparison
        </Text>
      </View>
      {sorted.map((candidate, idx) => (
        <VoteBarRow
          key={idx}
          candidate={candidate}
          rank={idx}
          maxVotes={maxVotes}
          isFinished={isFinished}
          index={idx}
        />
      ))}
    </View>
  );
};

// ============================================================
// ✅ Position Result Card
// ============================================================
const PositionResultCard = ({
  position,
  candidates,
  totalVoters,
  isFinished,
  index,
  onCandidatePress,
}) => {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(true);
  const [viewMode, setViewMode] = useState("list");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      delay: index * 100,
      useNativeDriver: true,
    }).start();
  }, []);

  const totalPositionVotes = candidates.reduce(
    (sum, c) => sum + (c.votes || 0),
    0,
  );

  const sortedByVotes = useMemo(
    () => [...candidates].sort((a, b) => (b.votes || 0) - (a.votes || 0)),
    [candidates],
  );
  const leadMargin =
    sortedByVotes.length > 1
      ? (sortedByVotes[0].votes || 0) - (sortedByVotes[1].votes || 0)
      : 0;

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <View
        className="bg-white rounded-2xl mb-4 overflow-hidden"
        style={SHADOWS.lg}
      >
        {/* Header */}
        <TouchableOpacity
          className="p-4"
          onPress={() => setExpanded(!expanded)}
          activeOpacity={0.7}
        >
          <View
            className="absolute inset-0 opacity-5"
            style={{ backgroundColor: getPrimaryColor() }}
          />

          <View className="flex-row justify-between items-center">
            <View className="flex-1">
              <View className="flex-row items-center">
                <Text className="text-lg font-bold text-gray-800">
                  {position.position_title || position.position}
                </Text>
                {isFinished && (
                  <View className="bg-green-500 rounded-full px-2 py-0.5 ml-2">
                    <Text className="text-white text-[10px] font-bold">✓</Text>
                  </View>
                )}
              </View>
              <View className="flex-row items-center mt-1">
                <View className="bg-primary-50 rounded-full px-2 py-0.5">
                  <Text className="text-primary-600 text-xs font-semibold">
                    {totalPositionVotes} total votes
                  </Text>
                </View>
                <View className="bg-gray-100 rounded-full px-2 py-0.5 ml-2">
                  <Text className="text-gray-500 text-xs">
                    {candidates.length} candidates
                  </Text>
                </View>
              </View>
            </View>
            <Ionicons
              name={expanded ? "chevron-up" : "chevron-down"}
              size={24}
              color={COLORS.neutral[400]}
            />
          </View>
        </TouchableOpacity>

        {/* List / Chart Toggle */}
        {expanded && candidates.length > 0 && (
          <View className="flex-row px-4 mb-2">
            <View className="flex-row bg-gray-100 rounded-lg p-0.5">
              <TouchableOpacity
                className={`flex-row items-center px-3 py-1.5 rounded-md ${
                  viewMode === "list" ? "bg-white" : ""
                }`}
                style={{
                  backgroundColor: viewMode === "list" ? "#ffffff" : "#f3f4f6",
                }}
                onPress={() => setViewMode("list")}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="list"
                  size={14}
                  color={
                    viewMode === "list"
                      ? getPrimaryColor()
                      : COLORS.neutral[400]
                  }
                />
                <Text
                  className={`text-xs font-semibold ml-1 ${
                    viewMode === "list" ? "text-primary-600" : "text-gray-400"
                  }`}
                  style={{
                    color:
                      viewMode === "list"
                        ? getPrimaryColor()
                        : COLORS.neutral[400],
                  }}
                >
                  List
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`flex-row items-center px-3 py-1.5 rounded-md ${
                  viewMode === "chart" ? "bg-white" : ""
                }`}
                style={{
                  backgroundColor: viewMode === "chart" ? "#ffffff" : "#f3f4f6",
                }}
                onPress={() => setViewMode("chart")}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="bar-chart"
                  size={14}
                  color={
                    viewMode === "chart"
                      ? getPrimaryColor()
                      : COLORS.neutral[400]
                  }
                />
                <Text
                  className={`text-xs font-semibold ml-1 ${
                    viewMode === "chart" ? "text-primary-600" : "text-gray-400"
                  }`}
                  style={{
                    color:
                      viewMode === "chart"
                        ? getPrimaryColor()
                        : COLORS.neutral[400],
                  }}
                >
                  Chart
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Candidates List / Chart */}
        {expanded &&
          (viewMode === "chart" ? (
            <View className="px-4 pb-4">
              <VoteBarChart candidates={candidates} isFinished={isFinished} />
            </View>
          ) : (
            <View className="px-4 pb-4">
              {candidates.map((candidate, idx) => (
                <CandidateResultCard
                  key={idx}
                  candidate={candidate}
                  rank={idx + 1}
                  totalPositionVotes={totalPositionVotes}
                  totalVoters={totalVoters}
                  isWinner={idx === 0 && isFinished && candidate.votes > 0}
                  isFinished={isFinished}
                  onPress={() => onCandidatePress(candidate)}
                  index={idx}
                  leadMargin={idx === 0 ? leadMargin : 0}
                />
              ))}
            </View>
          ))}
      </View>
    </Animated.View>
  );
};

// ============================================================
// ✅ Vote Ticket Modal
// ============================================================
const VoteTicketModal = ({ visible, onClose, candidate, votes, loading }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedTicket, setCopiedTicket] = useState("");

  const filteredVotes = useMemo(() => {
    if (!votes || votes.length === 0) return [];
    if (!searchQuery.trim()) return votes;
    const query = searchQuery.trim().toLowerCase();
    return votes.filter((item) =>
      item.ticket_number?.toLowerCase().includes(query),
    );
  }, [votes, searchQuery]);

  const copyTicketNumber = (ticketNumber) => {
    try {
      Clipboard.setString(ticketNumber);
      setCopiedTicket(ticketNumber);
      setCopied(true);
      if (Platform.OS === "android") {
        ToastAndroid.show(`Copied: ${ticketNumber}`, ToastAndroid.SHORT);
      }
      setTimeout(() => {
        setCopied(false);
        setCopiedTicket("");
      }, 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
      Alert.alert("Error", "Failed to copy ticket number.");
    }
  };

  const clearSearch = () => setSearchQuery("");

  const renderVoteItem = ({ item, index }) => (
    <TouchableOpacity
      className="flex-row items-center justify-between p-3 border-b border-gray-100"
      onPress={() => copyTicketNumber(item.ticket_number)}
      activeOpacity={0.7}
    >
      <View className="flex-1">
        <Text className="text-xs text-gray-500">Ticket #{index + 1}</Text>
        <Text className="font-mono font-semibold text-blue-600 text-base">
          {item.ticket_number}
        </Text>
        <View className="flex-row items-center mt-0.5">
          <Text className="text-xs text-gray-400">
            {new Date(item.voted_at).toLocaleString()}
          </Text>
          {item.has_receipt && (
            <View className="ml-2 bg-green-100 rounded-full px-2 py-0.5">
              <Text className="text-green-700 text-[10px] font-medium">
                ✓ Verified
              </Text>
            </View>
          )}
        </View>
      </View>
      <TouchableOpacity
        onPress={() => copyTicketNumber(item.ticket_number)}
        className="bg-blue-50 rounded-lg px-3 py-1.5"
      >
        <Text className="text-blue-600 text-xs font-medium">Copy</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const candidateName =
    candidate?.candidate_name ||
    candidate?.candidate?.candidate_name ||
    "Candidate";

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl p-6 max-h-[85%]">
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-1">
              <Text className="text-xl font-bold text-gray-800">
                Vote Tickets
              </Text>
              <Text className="text-sm text-gray-500">
                {candidateName} • {votes?.length || 0} votes
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="p-2 rounded-full bg-gray-100"
            >
              <Ionicons name="close" size={24} color={COLORS.neutral[500]} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View className="items-center justify-center py-12">
              <ActivityIndicator size="large" color={COLORS.primary[600]} />
              <Text className="text-gray-500 text-sm mt-4">
                Loading tickets...
              </Text>
            </View>
          ) : votes && votes.length > 0 ? (
            <>
              <View className="flex-row items-center bg-gray-100 rounded-xl px-3 mb-4">
                <Ionicons
                  name="search-outline"
                  size={20}
                  color={COLORS.neutral[400]}
                />
                <TextInput
                  className="flex-1 py-2 px-2 text-base"
                  placeholder="Search ticket number..."
                  placeholderTextColor={COLORS.neutral[400]}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="characters"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={clearSearch} className="p-1">
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={COLORS.neutral[400]}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {searchQuery.length > 0 && (
                <Text className="text-xs text-gray-500 mb-2">
                  Found {filteredVotes.length} of {votes.length} tickets
                </Text>
              )}

              <View className="bg-blue-50 rounded-xl p-3 mb-4 flex-row items-center">
                <Ionicons
                  name="information-circle"
                  size={20}
                  color={COLORS.primary[600]}
                />
                <Text className="text-blue-700 text-sm ml-2 flex-1">
                  Tap on any ticket number to copy it
                </Text>
              </View>

              {filteredVotes.length === 0 && searchQuery.length > 0 ? (
                <View className="items-center justify-center py-8">
                  <Ionicons
                    name="search-outline"
                    size={48}
                    color={COLORS.neutral[300]}
                  />
                  <Text className="text-gray-500 text-center mt-4">
                    No tickets found for "{searchQuery}"
                  </Text>
                  <TouchableOpacity onPress={clearSearch} className="mt-2">
                    <Text className="text-blue-600 font-medium">
                      Clear search
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <FlatList
                  data={filteredVotes}
                  keyExtractor={(item, index) =>
                    `${item.ticket_number}-${index}`
                  }
                  renderItem={renderVoteItem}
                  showsVerticalScrollIndicator={false}
                  maxHeight={height * 0.45}
                  ListFooterComponent={
                    <View className="py-4">
                      <Text className="text-center text-xs text-gray-400">
                        Showing {filteredVotes.length} ticket
                        {filteredVotes.length > 1 ? "s" : ""}
                      </Text>
                    </View>
                  }
                />
              )}
            </>
          ) : (
            <View className="items-center justify-center py-12">
              <Ionicons
                name="receipt-outline"
                size={48}
                color={COLORS.neutral[300]}
              />
              <Text className="text-gray-500 text-center mt-4">
                No vote tickets found
              </Text>
              <Text className="text-gray-400 text-sm text-center mt-1">
                Tickets will appear once votes are cast
              </Text>
            </View>
          )}

          <TouchableOpacity
            className="bg-primary-600 rounded-xl py-3 mt-4"
            style={{ backgroundColor: COLORS.primary[600] }}
            onPress={onClose}
          >
            <Text className="text-white text-center font-semibold">Close</Text>
          </TouchableOpacity>

          {copied && (
            <View className="absolute bottom-24 left-0 right-0 items-center">
              <View className="bg-green-500 rounded-lg px-4 py-2 shadow-lg">
                <View className="flex-row items-center">
                  <Ionicons name="checkmark-circle" size={18} color="white" />
                  <Text className="text-white font-medium ml-2">
                    Copied: {copiedTicket}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

// ============================================================
// ✅ Comment Item
// ============================================================
const CommentItem = ({ comment, index }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, []);

  const getInitials = () => {
    const first = comment.user?.first_name?.[0] || "";
    const last = comment.user?.last_name?.[0] || "";
    return (first + last).toUpperCase() || "?";
  };

  const getRandomColor = () => {
    const colors = ["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981"];
    return colors[comment.user_id % colors.length];
  };

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <View className="bg-white rounded-xl p-4 mb-3" style={SHADOWS.sm}>
        <View className="flex-row items-center mb-2">
          <View
            className="w-10 h-10 rounded-full items-center justify-center"
            style={{ backgroundColor: getRandomColor() + "20" }}
          >
            <Text
              className="text-sm font-bold"
              style={{ color: getRandomColor() }}
            >
              {getInitials()}
            </Text>
          </View>
          <View className="ml-3 flex-1">
            <Text className="font-semibold text-gray-800 text-sm">
              {comment.user?.first_name} {comment.user?.last_name}
            </Text>
            <Text className="text-[10px] text-gray-400">
              {new Date(comment.created_at).toLocaleString()}
            </Text>
          </View>
        </View>
        <Text className="text-gray-700 ml-12 text-sm leading-5">
          {comment.comment_text}
        </Text>
      </View>
    </Animated.View>
  );
};

// ============================================================
// ✅ Position Filter Bar
// ============================================================
const PositionFilterBar = ({ positions, selected, onSelect }) => {
  const { theme } = useTheme();
  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };
  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-4"
      contentContainerStyle={{ paddingRight: 8 }}
    >
      <TouchableOpacity
        className={`px-4 py-2 rounded-full mr-2 border ${
          selected === "all"
            ? "bg-primary-600 border-primary-600"
            : "bg-white border-gray-200"
        }`}
        style={{
          backgroundColor: selected === "all" ? getPrimaryColor() : "#ffffff",
          borderColor: selected === "all" ? getPrimaryColor() : "#e5e7eb",
        }}
        onPress={() => onSelect("all")}
        activeOpacity={0.7}
      >
        <Text
          className={`text-sm font-semibold ${
            selected === "all" ? "text-white" : "text-gray-600"
          }`}
          style={{
            color:
              selected === "all" ? getPrimaryTextColor() : COLORS.neutral[600],
          }}
        >
          All Positions
        </Text>
      </TouchableOpacity>
      {positions.map((position, idx) => {
        const isActive = selected === position;
        return (
          <TouchableOpacity
            key={idx}
            className={`px-4 py-2 rounded-full mr-2 border ${
              isActive
                ? "bg-primary-600 border-primary-600"
                : "bg-white border-gray-200"
            }`}
            style={{
              backgroundColor: isActive ? getPrimaryColor() : "#ffffff",
              borderColor: isActive ? getPrimaryColor() : "#e5e7eb",
            }}
            onPress={() => onSelect(position)}
            activeOpacity={0.7}
          >
            <Text
              className={`text-sm font-semibold ${
                isActive ? "text-white" : "text-gray-600"
              }`}
              style={{
                color: isActive ? getPrimaryTextColor() : COLORS.neutral[600],
              }}
              numberOfLines={1}
            >
              {position}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

// ============================================================
// ✅ Main Component
// ============================================================
const LiveResultsScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { theme } = useTheme();
  const { id } = route.params || {};

  const [activeTab, setActiveTab] = useState("results");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedPositionFilter, setSelectedPositionFilter] = useState("all");
  const [newComment, setNewComment] = useState("");

  const [ticketModalVisible, setTicketModalVisible] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [candidateVotes, setCandidateVotes] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const headerFade = useRef(new Animated.Value(0)).current;
  const livePulse = useRef(new Animated.Value(1)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  const {
    data: resultsData,
    isLoading,
    refetch: refetchResults,
    isRefetching,
  } = useLiveResults(id, {
    enabled: !!id,
    refetchInterval: 10000,
  });

  const { data: comments = [], refetch: refetchComments } = useComments(id, {
    enabled: !!id && activeTab === "comments",
  });

  const { mutate: postComment, isPending: submitting } = usePostComment();

  // Live pulse animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, {
          toValue: 1.2,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(livePulse, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  useEffect(() => {
    if (!id) {
      navigation.goBack();
    }
  }, [id]);

  useEffect(() => {
    Animated.timing(headerFade, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (resultsData) {
      setLastUpdated(new Date());
    }
  }, [resultsData]);

  const handleSubmitComment = () => {
    if (!newComment.trim()) return;

    postComment(
      {
        electionId: id,
        commentText: newComment,
      },
      {
        onSuccess: () => {
          setNewComment("");
          Alert.alert("Success", "Comment posted successfully!");
        },
        onError: (error) => {
          console.error("Failed to post comment:", error);
          Alert.alert("Error", "Failed to post comment. Please try again.");
        },
      },
    );
  };

  const handleCandidatePress = async (candidate) => {
    let candidateId = candidate.candidate_id;
    if (!candidateId && candidate.candidate) {
      candidateId = candidate.candidate.candidate_id;
    }
    if (!candidateId && candidate.candidate_details) {
      candidateId = candidate.candidate_details.candidate_id;
    }

    if (!candidateId) {
      Alert.alert("Error", "Candidate ID not found.");
      return;
    }

    setSelectedCandidate(candidate);
    setTicketModalVisible(true);
    setLoadingTickets(true);
    setCandidateVotes([]);

    try {
      const response = await voteAPI.getTicketsForCandidate(id, candidateId);
      if (response.data && response.data.success) {
        const tickets = response.data.data?.tickets || [];
        setCandidateVotes(tickets);
      } else {
        throw new Error(response.data?.message || "Failed to load tickets");
      }
    } catch (error) {
      console.error("Failed to fetch vote tickets:", error);
      if (error.response?.status === 404) {
        Alert.alert(
          "Not Available",
          "Vote tickets are not available for this candidate yet.",
        );
      } else {
        Alert.alert(
          "Error",
          error.response?.data?.message || "Failed to load vote tickets.",
        );
      }
      setCandidateVotes([]);
    } finally {
      setLoadingTickets(false);
    }
  };

  const processResults = () => {
    if (!resultsData?.results) return [];
    const resultsArray = resultsData.results;
    if (!Array.isArray(resultsArray)) return [];

    return resultsArray.map((item) => ({
      position: item.position_title,
      candidates: item.candidates || [],
      total_votes: (item.candidates || []).reduce(
        (sum, c) => sum + (c.votes || 0),
        0,
      ),
    }));
  };

  const displayResults = processResults();
  const positionTitles = displayResults.map(
    (p) => p.position_title || p.position,
  );
  const filteredResults =
    selectedPositionFilter === "all"
      ? displayResults
      : displayResults.filter(
          (p) => (p.position_title || p.position) === selectedPositionFilter,
        );

  const totalVoters = resultsData?.summary?.total_voters || 0;
  let votedCount = resultsData?.summary?.voted_count || 0;
  const totalVotesSum = resultsData?.summary?.total_votes_cast || 0;
  const turnoutPercentage = resultsData?.summary?.turnout_percentage || 0;

  if (votedCount === 0 && displayResults.length > 0) {
    const hasVotes = displayResults.some((position) =>
      position.candidates.some((c) => (c.votes || 0) > 0),
    );
    if (hasVotes) {
      votedCount = totalVotesSum;
    }
  }

  const election = resultsData?.election || resultsData;
  const isOngoing = election?.is_ongoing === true;
  const isFinished = election?.is_finished === true;

  const onRefresh = async () => {
    await Promise.all([refetchResults(), refetchComments()]);
    setLastUpdated(new Date());
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <View className="w-16 h-16 rounded-full bg-primary-100 items-center justify-center mb-4">
          <ActivityIndicator size="large" color={getPrimaryColor()} />
        </View>
        <Text className="text-gray-500 text-sm">Loading results...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-gray-50"
    >
      {/* HEADER */}
      <View
        className="pt-5 pb-4 px-4"
        style={{
          backgroundColor: isOngoing
            ? getPrimaryColor()
            : isFinished
              ? COLORS.neutral[700]
              : COLORS.warning,
        }}
      >
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
            <Ionicons
              name="arrow-back"
              size={24}
              color={getSecondaryTextColor()}
            />
          </TouchableOpacity>
          <Text
            className="text-lg font-bold flex-1 text-center"
            numberOfLines={1}
            style={{ color: getPrimaryTextColor() }}
          >
            {election?.title?.length > 25
              ? election.title.substring(0, 25) + "..."
              : election?.title}
          </Text>
          <View className="w-8" />
        </View>

        {/* Stats Row */}
        <View className="flex-row items-center justify-between mt-4">
          <View className="items-center">
            <Text
              style={{ color: getPrimaryColor() }}
              className="text-primary-100 text-xs"
            >
              Turnout
            </Text>
            <Text
              className="text-white text-2xl font-bold"
              style={{ color: getPrimaryTextColor() }}
            >
              {turnoutPercentage}%
            </Text>
          </View>

          <View className="items-center">
            <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-xs">Voters Voted</Text>
            <Text
              className="text-white text-sm font-bold"
              style={{ color: getPrimaryTextColor() }}
            >
              {votedCount} / {totalVoters}
            </Text>
          </View>

          <View className="items-center">
            <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-xs">Status</Text>
            {isOngoing ? (
              <Animated.View
                style={{ transform: [{ scale: livePulse }] }}
                className="bg-red-500 px-3 py-1 rounded-full flex-row items-center"
              >
                <View className="w-2 h-2 rounded-full bg-white mr-1" />
                <Text className="text-white text-xs font-semibold">LIVE</Text>
              </Animated.View>
            ) : isFinished ? (
              <View className="bg-green-500 px-3 py-1 rounded-full flex-row items-center">
                <Ionicons name="checkmark-done" size={12} color="white" />
                <Text className="text-white text-xs font-semibold ml-1">
                  FINAL
                </Text>
              </View>
            ) : (
              <View className="bg-yellow-500 px-3 py-1 rounded-full flex-row items-center">
                <Ionicons name="time-outline" size={12} color="white" />
                <Text className="text-white text-xs font-semibold ml-1">
                  UPCOMING
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Last Updated */}
        {lastUpdated && isOngoing && (
          <Text
            className="text-primary-100 text-[10px] text-center mt-3 opacity-60"
            style={{ color: getPrimaryTextColor() }}
          >
            Last updated: {lastUpdated.toLocaleTimeString()}
          </Text>
        )}
      </View>

      {/* TABS */}
      <View
        className="flex-row bg-white mt-4 mx-4 rounded-xl overflow-hidden"
        style={SHADOWS.sm}
      >
        <TouchableOpacity
          className={`flex-1 py-3 flex-row items-center justify-center ${
            activeTab === "results" ? "bg-primary-600" : "bg-white"
          }`}
          style={{
            backgroundColor:
              activeTab === "results" ? getPrimaryColor() : "#ffffff",
          }}
          onPress={() => setActiveTab("results")}
        >
          <Ionicons
            name="bar-chart-outline"
            size={16}
            color={
              activeTab === "results"
                ? getPrimaryTextColor()
                : COLORS.neutral[500]
            }
          />
          <Text
            className={`ml-2 font-semibold ${
              activeTab === "results" ? "text-white" : "text-gray-600"
            }`}
            style={{
              color:
                activeTab === "results"
                  ? getPrimaryTextColor()
                  : COLORS.neutral[600],
            }}
          >
            Results
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className={`flex-1 py-3 flex-row items-center justify-center ${
            activeTab === "comments" ? "bg-primary-600" : "bg-white"
          }`}
          style={{
            backgroundColor:
              activeTab === "comments" ? getPrimaryColor() : "#ffffff",
          }}
          onPress={() => setActiveTab("comments")}
        >
          <Ionicons
            name="chatbubbles-outline"
            size={16}
            color={
              activeTab === "comments"
                ? getPrimaryTextColor()
                : COLORS.neutral[500]
            }
          />
          <Text
            className={`ml-2 font-semibold ${
              activeTab === "comments" ? "text-white" : "text-gray-600"
            }`}
            style={{
              color:
                activeTab === "comments"
                  ? getPrimaryTextColor()
                  : COLORS.neutral[600],
            }}
          >
            Comments ({comments.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* VOTE TICKET MODAL */}
      <VoteTicketModal
        visible={ticketModalVisible}
        onClose={() => {
          setTicketModalVisible(false);
          setSelectedCandidate(null);
          setCandidateVotes([]);
        }}
        candidate={selectedCandidate}
        votes={candidateVotes}
        loading={loadingTickets}
      />

      {/* RESULTS TAB */}
      {activeTab === "results" ? (
        <ScrollView
          className="flex-1 p-4"
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={onRefresh}
              tintColor={getPrimaryColor()}
              colors={[getPrimaryColor()]}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {/* Anonymous Notice */}
          {isOngoing && (
            <View className="bg-yellow-50 rounded-xl p-3 mb-4 border border-yellow-200 flex-row items-center">
              <Ionicons name="eye-off" size={20} color={COLORS.warning} />
              <Text className="text-yellow-700 text-xs ml-2 flex-1">
                Candidate names are hidden until the election ends to ensure
                fairness.
              </Text>
            </View>
          )}

          {/* Results Summary Card */}
          <View className="bg-white rounded-xl p-4 mb-4" style={SHADOWS.md}>
            <View className="flex-row justify-between items-center">
              <View>
                <Text className="text-gray-500 text-xs">Total Voters</Text>
                <Text className="text-2xl font-bold text-gray-800">
                  {totalVoters}
                </Text>
              </View>
              <View className="w-px h-12 bg-gray-200" />
              <View>
                <Text className="text-gray-500 text-xs">Voters Voted</Text>
                <Text className="text-2xl font-bold text-green-600">
                  {votedCount}
                </Text>
              </View>
              <View className="w-px h-12 bg-gray-200" />
              <View>
                <Text className="text-gray-500 text-xs">Turnout</Text>
                <Text className="text-2xl font-bold text-primary-600">
                  {turnoutPercentage}%
                </Text>
              </View>
            </View>
          </View>

          {/* Position Filter */}
          {displayResults.length > 1 && (
            <PositionFilterBar
              positions={positionTitles}
              selected={selectedPositionFilter}
              onSelect={setSelectedPositionFilter}
            />
          )}

          {/* Position Results */}
          {displayResults.length > 0 ? (
            filteredResults.length > 0 ? (
              filteredResults.map((position, idx) => (
                <PositionResultCard
                  key={idx}
                  position={position}
                  candidates={position.candidates}
                  totalVoters={totalVoters}
                  isFinished={isFinished}
                  index={idx}
                  onCandidatePress={handleCandidatePress}
                />
              ))
            ) : (
              <View className="items-center justify-center py-16">
                <Ionicons
                  name="filter-outline"
                  size={40}
                  color={COLORS.neutral[300]}
                />
                <Text className="text-gray-500 font-medium text-center mt-3">
                  No matching position
                </Text>
                <TouchableOpacity
                  onPress={() => setSelectedPositionFilter("all")}
                  className="mt-2"
                >
                  <Text className="text-primary-600 font-medium text-sm">
                    Clear filter
                  </Text>
                </TouchableOpacity>
              </View>
            )
          ) : (
            <View className="items-center justify-center py-16">
              <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
                <Ionicons
                  name="bar-chart-outline"
                  size={40}
                  color={COLORS.neutral[400]}
                />
              </View>
              <Text className="text-gray-600 font-medium text-center">
                No results yet
              </Text>
              <Text className="text-gray-400 text-sm text-center mt-1">
                Votes will appear here as they are cast
              </Text>
            </View>
          )}

          {/* Footer */}
          <View className="items-center py-4">
            <Text className="text-gray-400 text-[10px]">
              {isOngoing
                ? "🔴 Live updates every 10 seconds"
                : "📊 Final results"}
            </Text>
          </View>
        </ScrollView>
      ) : (
        // COMMENTS TAB
        <View className="flex-1 p-4">
          {/* Comment Input */}
          {isOngoing || isFinished ? (
            <View className="flex-row space-x-2 mb-4">
              <View
                className="flex-1 bg-white rounded-xl px-4 border border-gray-200"
                style={SHADOWS.sm}
              >
                <TextInput
                  className="py-3 text-base"
                  placeholder="Share your thoughts about the election..."
                  placeholderTextColor={COLORS.neutral[400]}
                  value={newComment}
                  onChangeText={setNewComment}
                  multiline
                />
              </View>
              <TouchableOpacity
                className={`rounded-xl px-4 justify-center ${
                  !newComment.trim() || submitting
                    ? "bg-gray-400"
                    : "bg-primary-600"
                }`}
                style={{
                  backgroundColor:
                    !newComment.trim() || submitting
                      ? COLORS.neutral[400]
                      : getPrimaryColor(),
                }}
                onPress={handleSubmitComment}
                disabled={!newComment.trim() || submitting}
                // style={SHADOWS.sm}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Ionicons
                    name="send"
                    size={20}
                    color={getSecondaryTextColor()}
                  />
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View className="bg-yellow-50 rounded-xl p-3 mb-4 border border-yellow-200">
              <Text className="text-yellow-700 text-sm text-center">
                Comments will be available when the election starts.
              </Text>
            </View>
          )}

          {/* Comments List */}
          <ScrollView
            className="flex-1"
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => refetchComments()}
                tintColor={getPrimaryColor()}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {comments.length === 0 ? (
              <View className="items-center justify-center py-16">
                <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={40}
                    color={COLORS.neutral[400]}
                  />
                </View>
                <Text className="text-gray-600 font-medium text-center">
                  No comments yet
                </Text>
                <Text className="text-gray-400 text-sm text-center mt-1">
                  Be the first to share your thoughts!
                </Text>
              </View>
            ) : (
              comments.map((comment, idx) => (
                <CommentItem
                  key={comment.comment_id}
                  comment={comment}
                  index={idx}
                />
              ))
            )}
          </ScrollView>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

export default LiveResultsScreen;
