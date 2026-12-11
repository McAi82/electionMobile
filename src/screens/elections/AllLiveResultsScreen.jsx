// src/screens/elections/AllLiveResultsScreen.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Dimensions,
  Modal,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { electionAPI } from "../../api/elections";
import { commentAPI } from "../../api/comments";
import { FadeInUp, ScaleIn, Pulse } from "../../components/common/Animations";

const { width, height } = Dimensions.get("window");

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
// ✅ Helper: Get Initials from Name
// ============================================================
const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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
// ✅ Election Selector Chips
// ============================================================
const ElectionSelector = ({ elections, selected, onSelect }) => {
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";

  const filteredElections = useMemo(() => {
    if (!elections || elections.length === 0) return [];
    if (searchQuery.trim() === "") return elections;
    return elections.filter(
      (e) =>
        e.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.election_type?.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [elections, searchQuery]);

  return (
    <View className="mb-4">
      {/* Search Input */}
      <View
        className="flex-row items-center bg-white rounded-xl px-3 mb-3 border border-gray-200"
        style={SHADOWS.sm}
      >
        <Ionicons name="search-outline" size={20} color={COLORS.neutral[400]} />
        <TextInput
          className="flex-1 py-2 px-2 text-base"
          placeholder="Search election..."
          placeholderTextColor={COLORS.neutral[400]}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery !== "" && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons
              name="close-circle"
              size={20}
              color={COLORS.neutral[400]}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Election Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-row"
        contentContainerStyle={{ paddingBottom: 4 }}
      >
        {filteredElections.map((election) => {
          const isActive = selected === election.election_id;
          const isOngoing =
            new Date() >= new Date(election.voting_start) &&
            new Date() <= new Date(election.voting_end);

          return (
            <TouchableOpacity
              key={election.election_id}
              className={`px-4 py-2 rounded-full mr-2 border flex-row items-center ${
                isActive
                  ? "bg-primary-600 border-primary-600"
                  : "bg-white border-gray-200"
              }`}
              style={{
                backgroundColor: isActive ? getPrimaryColor() : "#ffffff",
                borderColor: isActive ? getPrimaryColor() : "#e5e7eb",
              }}
              onPress={() => onSelect(election.election_id)}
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
                {election.title.length > 20
                  ? election.title.substring(0, 20) + "..."
                  : election.title}
              </Text>
              {isOngoing && (
                <View
                  className={`ml-1.5 w-2 h-2 rounded-full ${isActive ? "bg-white" : "bg-red-500"}`}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

// ============================================================
// ✅ Election Result Card
// ============================================================
const ElectionResultCard = ({ election, onPress }) => {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  const now = new Date();
  const start = new Date(election.voting_start);
  const end = new Date(election.voting_end);
  const isOngoing = now >= start && now <= end;
  const isFinished = now > end;
  const isUpcoming = now < start;

  const getStatusConfig = () => {
    if (isOngoing)
      return {
        label: "LIVE",
        color: "#ef4444",
        bg: "#ef444415",
        icon: "radio-button-on",
        pulse: true,
      };
    if (isFinished)
      return {
        label: "ENDED",
        color: COLORS.neutral[500],
        bg: "#6b728015",
        icon: "checkmark-done",
        pulse: false,
      };
    return {
      label: "UPCOMING",
      color: "#f59e0b",
      bg: "#f59e0b15",
      icon: "time-outline",
      pulse: false,
    };
  };

  const status = getStatusConfig();

  const totalVotes =
    election.results?.reduce(
      (sum, pos) =>
        sum + (pos.candidates?.reduce((s, c) => s + (c.votes || 0), 0) || 0),
      0,
    ) || 0;

  const topCandidates =
    election.results?.flatMap((pos) => pos.candidates || []) || [];
  const topCandidate =
    topCandidates.length > 0
      ? topCandidates.reduce((a, b) =>
          (a.votes || 0) > (b.votes || 0) ? a : b,
        )
      : null;

  const totalVoters = election.summary?.total_voters || 0;
  const turnoutPercentage = election.summary?.turnout_percentage || 0;

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <TouchableOpacity
        className="bg-white rounded-2xl mb-4 overflow-hidden"
        style={SHADOWS.lg}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        {/* Header */}
        <View
          className="px-4 py-3"
          style={{
            backgroundColor: isOngoing
              ? getPrimaryColor()
              : isFinished
                ? COLORS.neutral[700]
                : COLORS.warning,
          }}
        >
          <View className="flex-row justify-between items-center">
            <View className="flex-1">
              <View className="flex-row items-center">
                <Text
                  className="text-xs font-bold tracking-wider"
                  style={{ color: getSecondaryTextColor() }}
                >
                  {election.election_type}
                </Text>
                {isOngoing && (
                  <View className="ml-2 flex-row items-center">
                    <View className="w-2 h-2 rounded-full bg-red-500 mr-1 animate-pulse" />
                    <Text className="text-red-400 text-[10px] font-bold">
                      LIVE
                    </Text>
                  </View>
                )}
              </View>
              <Text
                className="text-white text-base font-bold mt-0.5"
                numberOfLines={1}
                style={{ color: getPrimaryTextColor() }}
              >
                {election.title}
              </Text>
            </View>
            <View
              className={`px-2 py-1 rounded-full flex-row items-center ${
                isOngoing
                  ? "bg-red-500/30"
                  : isFinished
                    ? "bg-gray-500/30"
                    : "bg-yellow-500/30"
              }`}
            >
              <Text
                className="text-[10px] font-bold"
                style={{ color: status.color }}
              >
                {status.label}
              </Text>
            </View>
          </View>

          {/* Stats Row */}
          <View className="flex-row items-center justify-between mt-3">
            <View>
              <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-[10px]">Positions</Text>
              <Text
                className="text-white text-sm font-bold"
                style={{ color: getPrimaryTextColor() }}
              >
                {election.results?.length || 0}
              </Text>
            </View>
            <View>
              <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-[10px]">Total Votes</Text>
              <Text
                className="text-white text-sm font-bold"
                style={{ color: getPrimaryTextColor() }}
              >
                {totalVotes}
              </Text>
            </View>
            <View>
              <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-[10px]">Turnout</Text>
              <Text
                className="text-white text-sm font-bold"
                style={{ color: getPrimaryTextColor() }}
              >
                {turnoutPercentage}%
              </Text>
            </View>
          </View>
        </View>

        {/* Top Candidate Preview */}
        {topCandidate && isFinished && (
          <View className="px-4 pt-3">
            <View className="bg-green-50 rounded-xl p-3 flex-row justify-between items-center">
              <View>
                <Text className="text-[10px] text-gray-500 font-medium">
                  🏆 Top Candidate
                </Text>
                <Text className="font-semibold text-gray-800 text-sm">
                  {topCandidate.candidate_name || "Candidate"}
                </Text>
              </View>
              <Text className="text-green-600 font-bold text-lg">
                {topCandidate.votes || 0}
              </Text>
            </View>
          </View>
        )}

        {isOngoing && (
          <View className="px-4 pt-3">
            <View className="bg-blue-50 rounded-xl p-2 flex-row items-center">
              <Ionicons name="pulse" size={14} color={getPrimaryColor()} />
              <Text className="text-blue-600 text-xs ml-1 font-medium">
                Live results updating...
              </Text>
            </View>
          </View>
        )}

        {isUpcoming && (
          <View className="px-4 pt-3">
            <View className="bg-yellow-50 rounded-xl p-2 flex-row items-center">
              <Ionicons
                name="calendar-outline"
                size={14}
                color={COLORS.warning}
              />
              <Text className="text-yellow-600 text-xs ml-1 font-medium">
                Starts {new Date(election.voting_start).toLocaleDateString()}
              </Text>
            </View>
          </View>
        )}

        {/* Expand/Collapse Button */}
        <TouchableOpacity
          className="flex-row items-center justify-center py-2 border-t border-gray-100 mt-2"
          onPress={() => setExpanded(!expanded)}
        >
          <Text
            className="text-primary-600 text-xs font-semibold mr-1"
            style={{ color: getPrimaryColor() }}
          >
            {expanded ? "Hide Details" : "View Details"}
          </Text>
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={16}
            color={getPrimaryColor()}
          />
        </TouchableOpacity>

        {/* Expanded Position Results */}
        {expanded && election.results && election.results.length > 0 && (
          <View className="px-4 pb-4 pt-2">
            {election.results.map((position, idx) => {
              const totalPosVotes =
                position.candidates?.reduce(
                  (sum, c) => sum + (c.votes || 0),
                  0,
                ) || 0;
              const sortedCandidates = [...(position.candidates || [])].sort(
                (a, b) => (b.votes || 0) - (a.votes || 0),
              );

              return (
                <View key={idx} className="py-3 border-b border-gray-200">
                  <Text className="font-bold text-gray-700 text-sm mb-2">
                    {position.position_title || position.position}
                  </Text>
                  {sortedCandidates.slice(0, 3).map((candidate, cIdx) => {
                    const percentage =
                      totalPosVotes > 0
                        ? ((candidate.votes || 0) / totalPosVotes) * 100
                        : 0;
                    const isWinner = cIdx === 0 && isFinished;

                    return (
                      <View key={cIdx} className="mb-2">
                        <View className="flex-row justify-between items-center">
                          <View className="flex-row items-center flex-1">
                            {isWinner && (
                              <Ionicons
                                name="trophy"
                                size={12}
                                color={COLORS.success}
                              />
                            )}
                            <Text
                              className={`text-xs ml-1 ${isWinner ? "font-bold text-green-600" : "text-gray-600"}`}
                              numberOfLines={1}
                            >
                              {isFinished
                                ? candidate.candidate_name ||
                                  `Candidate ${cIdx + 1}`
                                : `Candidate ${String.fromCharCode(65 + cIdx)}`}
                            </Text>
                          </View>
                          <Text className="text-xs font-semibold text-gray-700">
                            {candidate.votes || 0}
                          </Text>
                        </View>
                        <View className="h-1.5 bg-gray-200 rounded-full mt-0.5 overflow-hidden">
                          <View
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(percentage, 100)}%`,
                              backgroundColor: isWinner
                                ? COLORS.success
                                : cIdx === 0
                                  ? getPrimaryColor()
                                  : theme.primary[300] || "#9fa8da",
                            }}
                          />
                        </View>
                      </View>
                    );
                  })}
                  {sortedCandidates.length > 3 && (
                    <Text className="text-[10px] text-gray-400 mt-1">
                      +{sortedCandidates.length - 3} more candidates
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

// ============================================================
// ✅ Empty State
// ============================================================
const EmptyState = ({ message, subMessage }) => (
  <View className="items-center justify-center py-20">
    <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
      <Ionicons
        name="bar-chart-outline"
        size={40}
        color={COLORS.neutral[400]}
      />
    </View>
    <Text className="text-gray-600 font-medium text-center text-lg">
      {message || "No Results Available"}
    </Text>
    <Text className="text-gray-400 text-sm text-center mt-2 px-8">
      {subMessage || "Results will appear once elections start."}
    </Text>
  </View>
);

// ============================================================
// ✅ Main Component
// ============================================================
const AllLiveResultsScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const [elections, setElections] = useState([]);
  const [filteredElections, setFilteredElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedElection, setSelectedElection] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeTab, setActiveTab] = useState("results");
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const headerFade = useRef(new Animated.Value(0)).current;
  const livePulse = useRef(new Animated.Value(1)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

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
    fetchAllResults();
    fetchAllComments();
    Animated.timing(headerFade, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    const interval = setInterval(() => {
      const hasOngoing = elections.some((e) => {
        const now = new Date();
        const start = new Date(e.voting_start);
        const end = new Date(e.voting_end);
        return now >= start && now <= end;
      });
      if (hasOngoing) {
        fetchAllResults(false);
        fetchAllComments(false);
        setLastUpdated(new Date());
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    applyFilter();
  }, [elections, selectedElection]);

  const fetchAllResults = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const response = await electionAPI.getAll();
      let electionsData = [];
      if (response.data?.elections) {
        electionsData = response.data.elections;
      } else if (response.data?.data) {
        electionsData = response.data.data;
      } else if (Array.isArray(response.data)) {
        electionsData = response.data;
      }

      const resultsPromises = electionsData.map(async (election) => {
        try {
          const resultResponse = await electionAPI.getResults(
            election.election_id,
          );
          const resultData = resultResponse.data;
          return {
            ...election,
            results: resultData?.results || [],
            summary: resultData?.summary || {},
          };
        } catch (error) {
          console.error(
            `Failed to fetch results for election ${election.election_id}:`,
            error,
          );
          return {
            ...election,
            results: [],
            summary: {},
          };
        }
      });

      const electionsWithResults = await Promise.all(resultsPromises);
      setElections(electionsWithResults);

      if (!selectedElection && electionsWithResults.length > 0) {
        setSelectedElection(electionsWithResults[0].election_id);
      }
    } catch (error) {
      console.error("Failed to fetch elections:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchAllComments = async (showLoading = true) => {
    try {
      const response = await electionAPI.getAll();
      let electionsData = [];
      if (response.data?.elections) {
        electionsData = response.data.elections;
      } else if (response.data?.data) {
        electionsData = response.data.data;
      } else if (Array.isArray(response.data)) {
        electionsData = response.data;
      }

      const commentPromises = electionsData.map(async (election) => {
        try {
          const commentResponse = await commentAPI.getByElection(
            election.election_id,
          );
          let commentsData = [];
          if (
            commentResponse.data?.comments &&
            Array.isArray(commentResponse.data.comments)
          ) {
            commentsData = commentResponse.data.comments;
          } else if (
            commentResponse.data?.data &&
            Array.isArray(commentResponse.data.data)
          ) {
            commentsData = commentResponse.data.data;
          } else if (Array.isArray(commentResponse.data)) {
            commentsData = commentResponse.data;
          }
          return {
            election_id: election.election_id,
            comments: commentsData,
          };
        } catch (error) {
          return {
            election_id: election.election_id,
            comments: [],
          };
        }
      });

      const allComments = await Promise.all(commentPromises);
      const commentsMap = {};
      allComments.forEach((item) => {
        commentsMap[item.election_id] = item.comments;
      });
      setComments(commentsMap);
    } catch (error) {
      console.error("Failed to fetch comments:", error);
    }
  };

  const applyFilter = () => {
    if (selectedElection) {
      setFilteredElections(
        elections.filter((e) => e.election_id === selectedElection),
      );
    } else {
      setFilteredElections(elections);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllResults(false);
    await fetchAllComments(false);
    setLastUpdated(new Date());
    setRefreshing(false);
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;
    if (!selectedElection) {
      Alert.alert(
        "Select Election",
        "Please select an election to comment on.",
      );
      return;
    }

    setSubmitting(true);
    try {
      await commentAPI.create({
        election_id: selectedElection,
        comment_text: newComment,
      });
      setNewComment("");
      await fetchAllComments(false);
      Alert.alert("Success", "Comment posted successfully!");
    } catch (error) {
      console.error("Failed to post comment:", error);
      Alert.alert("Error", "Failed to post comment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const hasOngoing = elections.some((e) => {
    const now = new Date();
    const start = new Date(e.voting_start);
    const end = new Date(e.voting_end);
    return now >= start && now <= end;
  });

  const currentElectionComments = selectedElection
    ? comments[selectedElection] || []
    : [];

  const selectedElectionTitle = selectedElection
    ? elections.find((e) => e.election_id === selectedElection)?.title ||
      "Selected Election"
    : "All Elections";

  if (loading) {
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
          backgroundColor: hasOngoing ? getPrimaryColor() : COLORS.neutral[700],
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
            All Live Results
          </Text>
          <View className="w-8" />
        </View>

        {/* Stats Row */}
        <View className="flex-row items-center justify-between mt-4">
          <View className="items-center">
            <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-xs">Elections</Text>
            <Text
              className="text-white text-2xl font-bold"
              style={{ color: getPrimaryTextColor() }}
            >
              {elections.length}
            </Text>
          </View>

          <View className="items-center">
            <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-xs">Ongoing</Text>
            <Text
              className="text-white text-sm font-bold"
              style={{ color: getPrimaryTextColor() }}
            >
              {
                elections.filter((e) => {
                  const now = new Date();
                  const start = new Date(e.voting_start);
                  const end = new Date(e.voting_end);
                  return now >= start && now <= end;
                }).length
              }
            </Text>
          </View>

          <View className="items-center">
            <Text style={{ color: getPrimaryTextColor() }} className="text-primary-100 text-xs">Status</Text>
            {hasOngoing ? (
              <Animated.View
                style={{ transform: [{ scale: livePulse }] }}
                className="bg-red-500 px-3 py-1 rounded-full flex-row items-center"
              >
                <View className="w-2 h-2 rounded-full bg-white mr-1" />
                <Text className="text-white text-xs font-semibold">LIVE</Text>
              </Animated.View>
            ) : (
              <View className="bg-gray-500 px-3 py-1 rounded-full flex-row items-center">
                <Ionicons name="checkmark-done" size={12} color="white" />
                <Text className="text-white text-xs font-semibold ml-1">
                  FINAL
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Last Updated */}
        {lastUpdated && hasOngoing && (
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
            Comments (
            {Object.values(comments).reduce((sum, arr) => sum + arr.length, 0)})
          </Text>
        </TouchableOpacity>
      </View>

      {/* RESULTS TAB */}
      {activeTab === "results" ? (
        <ScrollView
          className="flex-1 px-4 pt-4"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={getPrimaryColor()}
              colors={[getPrimaryColor()]}
            />
          }
        >
          {/* Election Selector */}
          <ElectionSelector
            elections={elections}
            selected={selectedElection}
            onSelect={setSelectedElection}
          />

          {/* Results List */}
          {filteredElections.length > 0 ? (
            filteredElections.map((election) => (
              <ElectionResultCard
                key={election.election_id}
                election={election}
                onPress={() => {}}
              />
            ))
          ) : (
            <EmptyState
              message="No Results Available"
              subMessage="Try selecting a different election or check back later."
            />
          )}

          {/* Footer */}
          <View className="items-center py-6">
            <Text className="text-gray-400 text-[10px]">
              {hasOngoing
                ? "🔴 Live updates every 10 seconds"
                : "📊 Results are final"}
            </Text>
          </View>
        </ScrollView>
      ) : (
        // COMMENTS TAB
        <View className="flex-1 p-4">
          {/* Comment Input */}
          <View className="flex-row space-x-2 mb-4">
            <View
              className="flex-1 bg-white rounded-xl px-4 border border-gray-200"
              style={SHADOWS.sm}
            >
              <TextInput
                className="py-3 text-base"
                placeholder={
                  selectedElection
                    ? `Comment on ${selectedElectionTitle}...`
                    : "Select an election to comment..."
                }
                placeholderTextColor={COLORS.neutral[400]}
                value={newComment}
                onChangeText={setNewComment}
                multiline
                editable={selectedElection !== null}
              />
            </View>
            <TouchableOpacity
              className={`rounded-xl px-4 justify-center ${
                !newComment.trim() || submitting || !selectedElection
                  ? "bg-gray-400"
                  : "bg-primary-600"
              }`}
              style={{
                backgroundColor:
                  !newComment.trim() || submitting || !selectedElection
                    ? COLORS.neutral[400]
                    : getPrimaryColor(),
              }}
              onPress={handleSubmitComment}
              disabled={!newComment.trim() || submitting || !selectedElection}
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

          {/* Election Selector for Comments */}
          <ElectionSelector
            elections={elections}
            selected={selectedElection}
            onSelect={setSelectedElection}
          />

          {/* Comments List */}
          <ScrollView
            className="flex-1"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchAllComments(false);
                  setRefreshing(false);
                }}
                tintColor={getPrimaryColor()}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {selectedElection ? (
              currentElectionComments.length > 0 ? (
                currentElectionComments.map((comment, idx) => (
                  <CommentItem
                    key={comment.comment_id}
                    comment={comment}
                    index={idx}
                  />
                ))
              ) : (
                <EmptyState
                  message="No Comments Yet"
                  subMessage={`Be the first to share your thoughts about ${selectedElectionTitle}!`}
                />
              )
            ) : (
              <EmptyState
                message="Select an Election"
                subMessage="Please select an election from the list above to view comments."
              />
            )}
          </ScrollView>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

export default AllLiveResultsScreen;
