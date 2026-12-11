// src/screens/profile/CampaignScheduleScreen.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  FlatList,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp } from "../../components/common/Animations";
import { useElections } from "../../hooks/useElections";
import { useCandidates } from "../../hooks/useCandidates";
import { campaignScheduleAPI } from "../../api/campaign";

// ============================================================
// ✅ Schedule Card Component
// ============================================================
const ScheduleCard = ({ schedule, index }) => {
  const { theme } = useTheme();

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  // DB enum: pending, ongoing, completed, cancelled
  const statusColors = {
    pending: "#f59e0b",
    scheduled: "#3b82f6",
    ongoing: "#22c55e",
    completed: "#8b5cf6",
    cancelled: "#ef4444",
  };

  const statusIcons = {
    pending: "time-outline",
    scheduled: "time-outline",
    ongoing: "play-circle-outline",
    completed: "checkmark-circle-outline",
    cancelled: "close-circle-outline",
  };

  const statusLabel = {
    pending: "Pending",
    scheduled: "Scheduled",
    ongoing: "Ongoing",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  const color = statusColors[schedule.status] || "#6b7280";
  const icon = statusIcons[schedule.status] || "calendar-outline";

  // ✅ Build section label from structured relation first,
  //    then fall back to the `course_section` string from the API.
  const sectionDisplay = useMemo(() => {
    const section = schedule.section;
    if (
      section?.course?.course_code &&
      section?.year_level &&
      section?.section_code
    ) {
      return `${section.course.course_code} - Year ${section.year_level} Section ${section.section_code}`;
    }
    if (section?.course?.course_code && section?.section_code) {
      return `${section.course.course_code} - Section ${section.section_code}`;
    }
    if (section?.course?.course_code) {
      return section.course.course_code;
    }
    return schedule.course_section || "General Campaign";
  }, [schedule]);

  return (
    <FadeInUp delay={index * 50}>
      <View
        className="bg-white rounded-xl mb-3 overflow-hidden"
        style={SHADOWS.md}
      >
        <View className="p-4">
          <View className="flex-row justify-between items-start">
            <View className="flex-1 pr-2">
              <Text className="font-bold text-gray-800 text-base">
                {sectionDisplay}
              </Text>

              {schedule.election?.title && (
                <Text className="text-gray-400 text-[11px] mt-0.5">
                  {schedule.election.title}
                </Text>
              )}

              <View className="flex-row items-center mt-1">
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={COLORS.neutral[400]}
                />
                <Text className="text-gray-500 text-xs ml-1">
                  {new Date(schedule.start_time).toLocaleDateString()}
                </Text>
              </View>

              <View className="flex-row items-center mt-0.5">
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={COLORS.neutral[400]}
                />
                <Text className="text-gray-500 text-xs ml-1">
                  {new Date(schedule.start_time).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  -{" "}
                  {new Date(schedule.end_time).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            </View>

            <View
              className="px-2 py-1 rounded-full flex-row items-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <Ionicons name={icon} size={12} color={color} />
              <Text className="text-xs font-semibold ml-1" style={{ color }}>
                {statusLabel[schedule.status] || schedule.status}
              </Text>
            </View>
          </View>

          {schedule.notes && (
            <View className="mt-2 pt-2 border-t border-gray-100">
              <Text className="text-gray-500 text-xs">{schedule.notes}</Text>
            </View>
          )}
        </View>
      </View>
    </FadeInUp>
  );
};

// ============================================================
// ✅ Candidate Select Modal
// ============================================================
const CandidateSelectModal = ({
  visible,
  onClose,
  candidates,
  selectedCandidate,
  onSelect,
  loading,
}) => {
  const { theme } = useTheme();

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl p-6 max-h-[80%]">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-gray-800">
              Select Candidate
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.neutral[500]} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View className="items-center justify-center py-8">
              <ActivityIndicator size="large" color={getPrimaryColor()} />
              <Text className="text-gray-500 text-sm mt-2">
                Loading candidates...
              </Text>
            </View>
          ) : candidates.length === 0 ? (
            <View className="items-center justify-center py-8">
              <Ionicons
                name="people-outline"
                size={48}
                color={COLORS.neutral[300]}
              />
              <Text className="text-gray-500 text-sm mt-2">
                No candidates available
              </Text>
            </View>
          ) : (
            <FlatList
              data={candidates}
              keyExtractor={(item) => item.candidate_id.toString()}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isSelected =
                  selectedCandidate?.candidate_id === item.candidate_id;
                const fullName =
                  `${item.user?.first_name || ""} ${item.user?.last_name || ""}`.trim();
                const position = item.position?.title || "Unknown Position";
                const partylist = item.partylist?.name || "Independent";

                return (
                  <TouchableOpacity
                    className={`py-3 px-4 rounded-xl mb-2 flex-row items-center ${isSelected ? "bg-primary-600" : "bg-gray-100"
                      }`}
                    style={{
                      backgroundColor: isSelected
                        ? getPrimaryColor()
                        : "#f3f4f6",
                    }}
                    onPress={() => {
                      onSelect(item);
                      onClose();
                    }}
                  >
                    <View className="flex-1">
                      <Text
                        className={`font-semibold ${isSelected ? "text-white" : "text-gray-800"
                          }`}
                        style={{
                          color: isSelected
                            ? getPrimaryTextColor()
                            : COLORS.neutral[800],
                        }}
                      >
                        {fullName || "Unknown Candidate"}
                      </Text>
                      <Text
                        className={`text-xs ${isSelected ? "text-primary-200" : "text-gray-500"
                          }`}
                        style={{
                          color: isSelected
                            ? getPrimaryTextColor()
                            : COLORS.neutral[500],
                        }}
                      >
                        {position} • {partylist}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={getPrimaryTextColor()}
                      />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

// ============================================================
// ✅ Election Filter Modal
// ============================================================
const ElectionFilterModal = ({
  visible,
  onClose,
  elections,
  selectedElection,
  onSelect,
}) => {
  const { theme } = useTheme();

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl p-6 max-h-[70%]">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-gray-800">
              Select Election
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.neutral[500]} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={elections}
            keyExtractor={(item) => item.election_id.toString()}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isSelected =
                selectedElection?.election_id === item.election_id;
              return (
                <TouchableOpacity
                  className={`py-3 px-4 rounded-xl mb-2 ${isSelected ? "bg-primary-600" : "bg-gray-100"
                    }`}
                  style={{
                    backgroundColor: isSelected ? getPrimaryColor() : "#f3f4f6",
                  }}
                  onPress={() => {
                    onSelect(item);
                    onClose();
                  }}
                >
                  <Text
                    className={`font-semibold ${isSelected ? "text-white" : "text-gray-700"
                      }`}
                    style={{
                      color: isSelected
                        ? getPrimaryTextColor()
                        : COLORS.neutral[700],
                    }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    className={`text-xs ${isSelected ? "text-primary-200" : "text-gray-500"
                      }`}
                    style={{
                      color: isSelected
                        ? getPrimaryTextColor()
                        : COLORS.neutral[500],
                    }}
                  >
                    {item.election_type} •{" "}
                    {new Date(item.voting_start).toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
};

// ============================================================
// ✅ Main Component
// ============================================================
const CampaignScheduleScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showCandidateModal, setShowCandidateModal] = useState(false);
  const [showElectionModal, setShowElectionModal] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  // ✅ TanStack Query - Get elections
  const { data: elections = [], isLoading: electionsLoading } = useElections();

  // ✅ TanStack Query - Get candidates for selected election
  const [selectedElection, setSelectedElection] = useState(null);
  const {
    data: candidates = [],
    isLoading: candidatesLoading,
    refetch: refetchCandidates,
  } = useCandidates(selectedElection?.election_id, {
    enabled: !!selectedElection?.election_id,
  });

  // ✅ Auto-select first election
  useEffect(() => {
    if (elections.length > 0 && !selectedElection) {
      setSelectedElection(elections[0]);
    }
  }, [elections]);

  // ✅ Auto-select first candidate
  useEffect(() => {
    if (candidates.length > 0 && !selectedCandidate) {
      setSelectedCandidate(candidates[0]);
    }
  }, [candidates]);

  // ✅ Fetch schedules when candidate changes
  useEffect(() => {
    if (selectedCandidate) {
      fetchSchedules();
    } else {
      setSchedules([]);
      setLoading(false);
    }
  }, [selectedCandidate]);

  // ✅ Animate on mount
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  // ============================================================
  // ✅ FIXED: Correct response shape is { data: { schedules: [...] } }
  // ============================================================
  const fetchSchedules = async () => {
    if (!selectedCandidate?.candidate_id) {
      setSchedules([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await campaignScheduleAPI.getByCandidate(
        selectedCandidate.candidate_id,
      );

      // Axios response → response.data → payload
      // Backend returns: { success, data: { candidate, schedules, total } }
      const payload = response?.data?.data;
      const schedules = Array.isArray(payload?.schedules)
        ? payload.schedules
        : [];

      setSchedules(schedules);
    } catch (error) {
      console.error("Failed to fetch schedules:", error);
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetchCandidates();
    await fetchSchedules();
    setRefreshing(false);
  };

  const getCandidateName = () => {
    if (!selectedCandidate) return "No Candidate Selected";
    const user = selectedCandidate.user;
    return (
      `${user?.first_name || ""} ${user?.last_name || ""}`.trim() ||
      "Unknown Candidate"
    );
  };

  const getCandidatePosition = () => {
    if (!selectedCandidate) return "";
    return selectedCandidate.position?.title || "";
  };

  const getCandidatePartylist = () => {
    if (!selectedCandidate) return "";
    return selectedCandidate.partylist?.name || "Independent";
  };

  if (electionsLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
        <Text className="text-gray-500 text-sm mt-4">Loading elections...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header - Solid Color */}
      <View
        className="pt-5 pb-6 px-4"
        style={{ backgroundColor: getPrimaryColor() }}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="p-1 mr-3"
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={getSecondaryTextColor()}
              />
            </TouchableOpacity>
            <View>
              <Text
                className="text-secondary-500 text-xs font-semibold tracking-wider uppercase"
                style={{ color: getSecondaryTextColor() }}
              >
                Campaign Schedule
              </Text>
              <Text
                className="text-white text-2xl font-bold tracking-tight"
                style={{ color: getPrimaryTextColor() }}
              >
                Schedules
              </Text>
            </View>
          </View>
          <TouchableOpacity
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
            onPress={onRefresh}
            disabled={loading}
          >
            <Ionicons
              name="refresh-outline"
              size={20}
              color={getSecondaryTextColor()}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filters */}
      <View className="bg-white p-4 border-b border-gray-200">
        <View className="flex-row space-x-3">
          {/* Election Filter */}
          <TouchableOpacity
            className="flex-1 bg-gray-100 rounded-xl px-4 py-3 flex-row items-center justify-between"
            onPress={() => setShowElectionModal(true)}
          >
            <View className="flex-1">
              <Text className="text-xs text-gray-500">Election</Text>
              <Text
                className="text-sm font-semibold text-gray-800"
                numberOfLines={1}
              >
                {selectedElection?.title || "Select Election"}
              </Text>
            </View>
            <Ionicons
              name="chevron-down"
              size={20}
              color={COLORS.neutral[400]}
            />
          </TouchableOpacity>

          {/* Candidate Filter */}
          <TouchableOpacity
            className="flex-1 bg-gray-100 rounded-xl px-4 py-3 flex-row items-center justify-between"
            onPress={() => setShowCandidateModal(true)}
            disabled={!selectedElection}
          >
            <View className="flex-1">
              <Text className="text-xs text-gray-500">Candidate</Text>
              <Text
                className="text-sm font-semibold text-gray-800"
                numberOfLines={1}
              >
                {getCandidateName()}
              </Text>
            </View>
            <Ionicons
              name="chevron-down"
              size={20}
              color={COLORS.neutral[400]}
            />
          </TouchableOpacity>
        </View>

        {/* Selected Candidate Info */}
        {selectedCandidate && (
          <View className="mt-3 flex-row items-center bg-primary-50 rounded-xl px-3 py-2">
            <Ionicons name="person-circle-outline" size={20} color="black" />
            <Text
              className="text-primary-700 text-sm ml-2 font-medium"
              style={{ color: "black" }}
            >
              {getCandidateName()}
            </Text>
            <Text
              className="text-primary-500 text-xs ml-2"
              style={{ color: "black" }}
            >
              • {getCandidatePosition()}
            </Text>
            {getCandidatePartylist() !== "Independent" && (
              <Text
                className="text-primary-400 text-xs ml-2"
                style={{ color: "black" }}
                numberOfLines={1}
              >
                • {getCandidatePartylist()}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Schedules List */}
      <ScrollView
        className="flex-1 p-4"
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
        {loading ? (
          <View className="items-center justify-center py-16">
            <ActivityIndicator size="large" color={getPrimaryColor()} />
            <Text className="text-gray-500 text-sm mt-4">
              Loading schedules...
            </Text>
          </View>
        ) : schedules.length > 0 ? (
          <>
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-gray-500 text-sm">
                {schedules.length}{" "}
                {schedules.length === 1 ? "schedule" : "schedules"} found
              </Text>
              <View className="bg-gray-100 rounded-full px-2 py-0.5">
                <Text className="text-xs text-gray-600">
                  {schedules.filter((s) => s.status === "ongoing").length}{" "}
                  ongoing
                </Text>
              </View>
            </View>
            {schedules.map((schedule, index) => (
              <ScheduleCard
                key={schedule.schedule_id ?? index}
                schedule={schedule}
                index={index}
              />
            ))}
          </>
        ) : (
          <View className="items-center justify-center py-16">
            <Ionicons
              name="calendar-outline"
              size={64}
              color={COLORS.neutral[300]}
            />
            <Text className="text-gray-600 font-medium text-center mt-4">
              No schedules found
            </Text>
            <Text className="text-gray-400 text-sm text-center mt-1">
              {selectedCandidate
                ? "This candidate has no campaign schedules yet."
                : "Please select a candidate to view schedules."}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Election Filter Modal */}
      <ElectionFilterModal
        visible={showElectionModal}
        onClose={() => setShowElectionModal(false)}
        elections={elections}
        selectedElection={selectedElection}
        onSelect={(election) => {
          setSelectedElection(election);
          setSelectedCandidate(null);
          setSchedules([]);
          setLoading(false);
        }}
      />

      {/* Candidate Select Modal */}
      <CandidateSelectModal
        visible={showCandidateModal}
        onClose={() => setShowCandidateModal(false)}
        candidates={candidates}
        selectedCandidate={selectedCandidate}
        onSelect={(candidate) => {
          setSelectedCandidate(candidate);
        }}
        loading={candidatesLoading}
      />
    </View>
  );
};

export default CampaignScheduleScreen;