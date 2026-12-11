// src/screens/candidates/CandidateComparisonScreen.jsx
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
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Animated,
  Dimensions,
  RefreshControl,
  Modal,
  FlatList,
  TextInput,
} from "react-native";
import { getUserPhotoUrl } from "../../utils/photo";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp, FadeInLeft } from "../../components/common/Animations";
import { getBaseUrl } from "../../config/api";
import { useElections } from "../../hooks/useElections";
import { useCandidates, candidateKeys } from "../../hooks/useCandidates";
import { useQueryClient } from "@tanstack/react-query";
import { candidateAPI } from "../../api/candidates";

const { width } = Dimensions.get("window");
const EMPTY_ARRAY = [];

// ============================================================
// ✅ Helper Functions
// ============================================================
const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${getBaseUrl}${path}`;
};

const getCourseDisplay = (user) => {
  if (!user) return "N/A";
  if (user.course && typeof user.course === "object") {
    return user.course.course_code || user.course.course_name || "N/A";
  }
  if (typeof user.course === "string") return user.course;
  return "N/A";
};

// ============================================================
// ✅ Candidate Card (List View)
// ============================================================
const CandidateCard = ({
  candidate,
  onPress,
  index,
  isSelected,
  showSelect = false,
  isLast = false,
}) => {
  const { theme } = useTheme();
  const user = candidate.user || candidate;
  const photoUrl =
    getUserPhotoUrl(user) || getImageUrl(candidate?.photo_url);
  const courseDisplay = getCourseDisplay(user);
  const firstName = user?.first_name || candidate?.first_name || "";
  const lastName = user?.last_name || candidate?.last_name || "";
  const positionTitle =
    candidate.position?.title || candidate?.position_title || "";
  const partylistName =
    candidate.partylist?.name || candidate?.partylist_name || "Independent";
  const yearLevel = user?.year_level || candidate?.year_level || "";

  const initials =
    `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  // Light tint for the selected row (no card/border in the list design).
  const selectedTint = /^#[0-9a-f]{6}$/i.test(getPrimaryColor())
    ? `${getPrimaryColor()}14`
    : "#eef2ff";

  const handlePress = () => {
    if (!candidate?.candidate_id) {
      console.warn("⚠️ [CandidateCard] Cannot press: missing ID");
      Alert.alert("Error", "Candidate data is incomplete");
      return;
    }
    onPress(candidate);
  };

  return (
    <FadeInUp delay={index * 50}>
      <TouchableOpacity
        className={`${isLast ? "" : "border-b border-gray-200"}`}
        style={isSelected ? { backgroundColor: selectedTint } : undefined}
        onPress={handlePress}
        activeOpacity={0.6}
      >
        <View className="flex-row items-center px-2 py-3">
          {showSelect && (
            <View className="mr-3 items-center justify-center">
              <View
                className={`w-6 h-6 rounded-full border-2 items-center justify-center ${isSelected
                    ? "border-primary-500 bg-primary-500"
                    : "border-gray-300"
                  }`}
                style={{
                  borderColor: isSelected ? getPrimaryColor() : "#d1d5db",
                  backgroundColor: isSelected
                    ? getPrimaryColor()
                    : "transparent",
                }}
              >
                {isSelected && (
                  <Ionicons
                    name="checkmark"
                    size={14}
                    color={getPrimaryTextColor()}
                  />
                )}
              </View>
            </View>
          )}

          <View className="w-14 h-14 rounded-full bg-gray-200 items-center justify-center overflow-hidden">
            {photoUrl ? (
              <Image source={{ uri: photoUrl }} className="w-full h-full" />
            ) : (
              <View
                className="w-full h-full items-center justify-center"
                style={{ backgroundColor: getPrimaryColor() }}
              >
                <Text
                  className="text-white font-bold text-base"
                  style={{ color: getPrimaryTextColor() }}
                >
                  {initials}
                </Text>
              </View>
            )}
          </View>

          <View className="flex-1 ml-3">
            <Text className="font-bold text-gray-800 text-base">
              {firstName} {lastName}
            </Text>
            <View className="flex-row items-center mt-0.5">
              <Ionicons name="medal-outline" size={12} color={COLORS.warning} />
              <Text className="text-amber-600 text-xs ml-1 font-medium">
                {positionTitle}
              </Text>
            </View>
            {partylistName !== "Independent" && (
              <View className="flex-row items-center mt-0.5">
                <Ionicons
                  name="flag-outline"
                  size={10}
                  color={COLORS.neutral[500]}
                />
                <Text className="text-gray-500 text-[10px] ml-1">
                  {partylistName}
                </Text>
              </View>
            )}
            <View className="flex-row mt-1">
              <View className="bg-gray-100 rounded-full px-2 py-0.5 mr-2">
                <Text className="text-[10px] text-gray-600">
                  {courseDisplay}
                </Text>
              </View>
              {yearLevel && (
                <View className="bg-gray-100 rounded-full px-2 py-0.5">
                  <Text className="text-[10px] text-gray-600">
                    Year {yearLevel}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <Ionicons
            name="chevron-forward"
            size={18}
            color={COLORS.neutral[400]}
          />
        </View>
      </TouchableOpacity>
    </FadeInUp>
  );
};

// ============================================================
// ✅ Position Group (List View)
// ============================================================
const PositionGroup = ({
  position,
  candidates,
  onCandidatePress,
  selectedCandidates,
  onSelectCandidate,
  showSelect = false,
  isComparisonMode = false,
}) => {
  const [expanded, setExpanded] = useState(true);

  return (
    <View className="mb-4">
      <TouchableOpacity
        className="flex-row items-center mb-2"
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View className="w-1 h-6 bg-secondary-500 rounded-full mr-2" />
        <Text className="text-lg font-bold text-gray-800 flex-1">
          {position}
        </Text>
        <View className="bg-gray-200 rounded-full px-2 py-0.5">
          <Text className="text-[10px] text-gray-600">{candidates.length}</Text>
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={COLORS.neutral[400]}
          className="ml-2"
        />
      </TouchableOpacity>

      {expanded && (
        <View className="border-t border-gray-200">
          {candidates.map((candidate, idx) => (
            <CandidateCard
              key={candidate.candidate_id}
              candidate={candidate}
              index={idx}
              isLast={idx === candidates.length - 1}
              onPress={() => {
                if (isComparisonMode && onSelectCandidate) {
                  onSelectCandidate(candidate);
                } else {
                  onCandidatePress(candidate);
                }
              }}
              isSelected={selectedCandidates?.some(
                (c) => c.candidate_id === candidate.candidate_id,
              )}
              showSelect={showSelect}
            />
          ))}
        </View>
      )}
    </View>
  );
};

// ============================================================
// ✅ Comparison View - Side by Side
// ============================================================
const ComparisonView = ({ candidates, onClose, onViewProfile }) => {
  const { theme } = useTheme();
  const [viewMode, setViewMode] = useState("grid");

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryLightColor = () => {
    return theme.solid?.primaryLight || theme.primary[600] || "#3949ab";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  if (candidates.length === 0) {
    return (
      <View className="items-center justify-center py-16">
        <Ionicons name="people-outline" size={48} color={COLORS.neutral[300]} />
        <Text className="text-gray-500 text-center mt-4">
          No candidates selected for comparison
        </Text>
      </View>
    );
  }

  const comparisonData = candidates.map((candidate) => {
    const user = candidate.user || candidate;
    return {
      candidate_id: candidate.candidate_id,
      name: `${user?.first_name || ""} ${user?.last_name || ""}`.trim(),
      partylist: candidate.partylist?.name || "Independent",
      position: candidate.position?.title || "",
      course: getCourseDisplay(user),
      yearLevel: user?.year_level || "",
      platform: candidate.platform || "No platform information provided.",
      qualifications:
        candidate.qualifications || "No qualification information provided.",
      photoUrl: getUserPhotoUrl(user) || getImageUrl(candidate?.photo_url),
      initials:
        `${user?.first_name?.[0] || ""}${user?.last_name?.[0] || ""}`.toUpperCase(),
    };
  });

  return (
    <View className="flex-1">
      <View className="flex-row justify-between items-center mb-4">
        <View>
          <Text className="text-lg font-bold text-gray-800">
            Comparing {candidates.length} Candidates
          </Text>
          <Text className="text-xs text-gray-500">
            {comparisonData[0]?.position || "Various Positions"}
          </Text>
        </View>
        <View className="flex-row">
          <TouchableOpacity
            className={`px-3 py-1.5 rounded-lg mr-2 ${viewMode === "grid" ? "bg-primary-600" : "bg-gray-100"
              }`}
            style={{
              backgroundColor:
                viewMode === "grid" ? getPrimaryColor() : "#f3f4f6",
            }}
            onPress={() => setViewMode("grid")}
          >
            <Ionicons
              name="grid-outline"
              size={16}
              color={
                viewMode === "grid"
                  ? getPrimaryTextColor()
                  : COLORS.neutral[500]
              }
            />
          </TouchableOpacity>
          <TouchableOpacity
            className={`px-3 py-1.5 rounded-lg ${viewMode === "list" ? "bg-primary-600" : "bg-gray-100"
              }`}
            style={{
              backgroundColor:
                viewMode === "list" ? getPrimaryColor() : "#f3f4f6",
            }}
            onPress={() => setViewMode("list")}
          >
            <Ionicons
              name="list-outline"
              size={16}
              color={
                viewMode === "list"
                  ? getPrimaryTextColor()
                  : COLORS.neutral[500]
              }
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {viewMode === "grid" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 16 }}
          >
            {comparisonData.map((candidate, idx) => (
              <TouchableOpacity
                key={candidate.candidate_id}
                className="bg-white rounded-2xl mr-4 overflow-hidden"
                style={{ width: width * 0.75, ...SHADOWS.lg }}
                onPress={() => onViewProfile(candidates[idx])}
                activeOpacity={0.7}
              >
                <View
                  className="items-center pt-6 pb-4"
                  style={{ backgroundColor: getPrimaryColor() }}
                >
                  <View className="relative">
                    <View className="w-24 h-24 rounded-full bg-white items-center justify-center overflow-hidden border-3 border-secondary-500">
                      {candidate.photoUrl ? (
                        <Image
                          source={{ uri: candidate.photoUrl }}
                          className="w-full h-full"
                        />
                      ) : (
                        <View
                          className="w-full h-full items-center justify-center"
                          style={{ backgroundColor: getPrimaryLightColor() }}
                        >
                          <Text
                            className="text-white text-2xl font-bold"
                            style={{ color: getPrimaryTextColor() }}
                          >
                            {candidate.initials}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-secondary-500 items-center justify-center border-2 border-white">
                      <Text
                        className="font-bold text-sm"
                        style={{ color: getPrimaryColor() }}
                      >
                        {idx + 1}
                      </Text>
                    </View>
                  </View>
                  <Text
                    className="text-white font-bold text-center text-lg mt-3"
                    style={{ color: getPrimaryTextColor() }}
                  >
                    {candidate.name}
                  </Text>
                  <Text
                    className="text-sm text-center"
                    style={{ color: getSecondaryTextColor() }}
                  >
                    {candidate.partylist}
                  </Text>
                </View>

                <View className="p-4">
                  <View className="mb-3">
                    <View className="flex-row items-center mb-1">
                      <Ionicons
                        name="medal-outline"
                        size={14}
                        color={getPrimaryColor()}
                      />
                      <Text className="text-sm font-semibold text-gray-600 ml-1">
                        Position
                      </Text>
                    </View>
                    <Text className="text-sm text-gray-800">
                      {candidate.position || "N/A"}
                    </Text>
                  </View>

                  <View className="mb-3">
                    <View className="flex-row items-center mb-1">
                      <Ionicons
                        name="school-outline"
                        size={14}
                        color={getPrimaryColor()}
                      />
                      <Text className="text-sm font-semibold text-gray-600 ml-1">
                        Course & Year
                      </Text>
                    </View>
                    <Text className="text-sm text-gray-800">
                      {candidate.course}{" "}
                      {candidate.yearLevel
                        ? `- Year ${candidate.yearLevel}`
                        : ""}
                    </Text>
                  </View>

                  <View className="mb-3">
                    <View className="flex-row items-center mb-1">
                      <Ionicons
                        name="document-text-outline"
                        size={14}
                        color={getPrimaryColor()}
                      />
                      <Text className="text-sm font-semibold text-gray-600 ml-1">
                        Platform
                      </Text>
                    </View>
                    <Text
                      className="text-sm text-gray-600 leading-4"
                      numberOfLines={2}
                    >
                      {candidate.platform}
                    </Text>
                  </View>

                  <TouchableOpacity
                    className="rounded-xl py-2 mt-2"
                    style={{ backgroundColor: getPrimaryColor() }}
                    onPress={() => onViewProfile(candidates[idx])}
                  >
                    <Text
                      className="text-white text-center text-sm font-semibold"
                      style={{ color: getPrimaryTextColor() }}
                    >
                      View Full Profile
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          comparisonData.map((candidate, idx) => (
            <TouchableOpacity
              key={candidate.candidate_id}
              className="bg-white rounded-xl mb-3 p-4 overflow-hidden"
              style={SHADOWS.md}
              onPress={() => onViewProfile(candidates[idx])}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center">
                <View className="w-14 h-14 rounded-full bg-gray-200 items-center justify-center overflow-hidden">
                  {candidate.photoUrl ? (
                    <Image
                      source={{ uri: candidate.photoUrl }}
                      className="w-full h-full"
                    />
                  ) : (
                    <View
                      className="w-full h-full items-center justify-center"
                      style={{ backgroundColor: getPrimaryLightColor() }}
                    >
                      <Text
                        className="text-white font-bold text-base"
                        style={{ color: getPrimaryTextColor() }}
                      >
                        {candidate.initials}
                      </Text>
                    </View>
                  )}
                </View>
                <View className="flex-1 ml-3">
                  <Text className="font-bold text-gray-800 text-base">
                    {candidate.name}
                  </Text>
                  <Text className="text-gray-500 text-xs">
                    {candidate.position}
                  </Text>
                  <Text className="text-gray-400 text-xs">
                    {candidate.partylist}
                  </Text>
                  <View className="flex-row mt-1">
                    <View className="bg-gray-100 rounded-full px-2 py-0.5 mr-2">
                      <Text className="text-[10px] text-gray-600">
                        {candidate.course}
                      </Text>
                    </View>
                    {candidate.yearLevel && (
                      <View className="bg-gray-100 rounded-full px-2 py-0.5">
                        <Text className="text-[10px] text-gray-600">
                          Year {candidate.yearLevel}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={COLORS.neutral[400]}
                />
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

// ============================================================
// ✅ Filter Modal
// ============================================================
const FilterModal = ({
  visible,
  onClose,
  positions,
  selectedPosition,
  onSelect,
}) => {
  const { theme } = useTheme();

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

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
              Filter by Position
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.neutral[500]} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              className={`py-3 px-4 rounded-xl mb-2 ${selectedPosition === "all" ? "bg-primary-600" : "bg-gray-100"
                }`}
              style={{
                backgroundColor:
                  selectedPosition === "all" ? getPrimaryColor() : "#f3f4f6",
              }}
              onPress={() => {
                onSelect("all");
                onClose();
              }}
            >
              <Text
                className={`font-semibold ${selectedPosition === "all" ? "text-white" : "text-gray-700"
                  }`}
                style={{
                  color:
                    selectedPosition === "all"
                      ? getPrimaryTextColor()
                      : COLORS.neutral[700],
                }}
              >
                All Positions
              </Text>
            </TouchableOpacity>

            {positions.map((position) => (
              <TouchableOpacity
                key={position}
                className={`py-3 px-4 rounded-xl mb-2 ${selectedPosition === position
                    ? "bg-primary-600"
                    : "bg-gray-100"
                  }`}
                style={{
                  backgroundColor:
                    selectedPosition === position
                      ? getPrimaryColor()
                      : "#f3f4f6",
                }}
                onPress={() => {
                  onSelect(position);
                  onClose();
                }}
              >
                <Text
                  className={`font-semibold ${selectedPosition === position
                      ? "text-white"
                      : "text-gray-700"
                    }`}
                  style={{
                    color:
                      selectedPosition === position
                        ? getPrimaryTextColor()
                        : COLORS.neutral[700],
                  }}
                >
                  {position}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ============================================================
// ✅ Main Component
// ============================================================
const CandidateComparisonScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  // ✅ State declarations
  const [selectedElection, setSelectedElection] = useState("");
  const [selectedPosition, setSelectedPosition] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isComparisonMode, setIsComparisonMode] = useState(false);
  const [selectedCandidates, setSelectedCandidates] = useState([]);
  const [showComparison, setShowComparison] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const hasLoaded = useRef(false);

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryLightColor = () => {
    return theme.solid?.primaryLight || theme.primary[600] || "#3949ab";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  // ✅ TanStack Query - Get elections
  const {
    data: elections = EMPTY_ARRAY,
    isLoading: electionsLoading,
    refetch: refetchElections,
  } = useElections();

  // ✅ Set first election when data loads
  useEffect(() => {
    if (elections.length > 0 && !selectedElection && !hasLoaded.current) {
      setSelectedElection(elections[0].election_id.toString());
      hasLoaded.current = true;
    }
  }, [elections]);

  // ✅ TanStack Query - Get candidates
  const {
    data: candidatesData = EMPTY_ARRAY,
    isLoading: candidatesLoading,
    refetch: refetchCandidates,
    isFetching,
  } = useCandidates(selectedElection, {
    enabled: !!selectedElection,
    staleTime: 5 * 60 * 1000,
  });

  // ✅ Process candidates using useMemo
  const processedData = useMemo(() => {
    if (!candidatesData || candidatesData.length === 0) {
      return { candidates: [], grouped: {}, positions: [] };
    }

    const approvedCandidates = candidatesData.filter((c) => c.is_approved);
    const grouped = {};
    const positionList = [];

    approvedCandidates.forEach((candidate) => {
      const position = candidate.position?.title || "Other";
      if (!grouped[position]) {
        grouped[position] = [];
        positionList.push(position);
      }
      grouped[position].push(candidate);
    });

    return {
      candidates: approvedCandidates,
      grouped: grouped,
      positions: positionList,
    };
  }, [candidatesData]);

  // ✅ Log candidate IDs
  useEffect(() => {
    console.log("📊 [CandidateComparison] Processed data:", {
      totalCandidates: processedData.candidates.length,
      positions: processedData.positions,
    });
    processedData.candidates.forEach((c, idx) => {
      console.log(
        `   [${idx}] Candidate ID: ${c.candidate_id}, Name: ${c.user?.first_name || c.first_name}`,
      );
    });
  }, [processedData]);

  // ✅ Prefetch candidate details
  const prefetchCandidate = useCallback(
    (candidateId) => {
      if (!candidateId) {
        console.warn("⚠️ Cannot prefetch: candidate ID is missing");
        return;
      }
      console.log(`🔍 Prefetching candidate ${candidateId}...`);
      queryClient
        .prefetchQuery({
          queryKey: candidateKeys.detail(candidateId),
          queryFn: async () => {
            const response = await candidateAPI.getById(candidateId);
            return response.data?.candidate || response.data || {};
          },
          staleTime: 10 * 60 * 1000,
        })
        .catch((err) => {
          console.warn(
            `⚠️ Failed to prefetch candidate ${candidateId}:`,
            err.message,
          );
        });
    },
    [queryClient],
  );

  // ✅ Navigate to candidate profile
  const handleCandidatePress = useCallback(
    (candidate) => {
      const candidateId = candidate?.candidate_id;
      if (!candidateId) {
        console.warn("⚠️ Attempted to navigate with null candidate ID");
        Alert.alert("Error", "Candidate ID is missing");
        return;
      }
      console.log(`📱 Navigating to candidate: ${candidateId}`);
      prefetchCandidate(candidateId);
      navigation.navigate("CandidateProfile", {
        id: candidateId,
        _t: Date.now(),
      });
    },
    [navigation, prefetchCandidate],
  );

  // ✅ Animate on mount
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetchCandidates();
    await refetchElections();
    setRefreshing(false);
  };

  const toggleComparisonMode = () => {
    if (!isComparisonMode) {
      setIsComparisonMode(true);
      setSelectedCandidates([]);
    } else {
      setIsComparisonMode(false);
      setSelectedCandidates([]);
      setShowComparison(false);
    }
  };

  const toggleCandidateSelection = (candidate) => {
    const isSelected = selectedCandidates.some(
      (c) => c.candidate_id === candidate.candidate_id,
    );

    if (isSelected) {
      setSelectedCandidates(
        selectedCandidates.filter(
          (c) => c.candidate_id !== candidate.candidate_id,
        ),
      );
    } else {
      if (selectedCandidates.length < 3) {
        setSelectedCandidates([...selectedCandidates, candidate]);
        prefetchCandidate(candidate.candidate_id);
      } else {
        Alert.alert(
          "Limit Reached",
          "You can only compare up to 3 candidates at a time.",
        );
      }
    }
  };

  const startComparison = () => {
    if (selectedCandidates.length < 2) {
      Alert.alert(
        "Not Enough Candidates",
        "Please select at least 2 candidates to compare.",
      );
      return;
    }
    setShowComparison(true);
  };

  const clearSelection = () => {
    setSelectedCandidates([]);
    setShowComparison(false);
  };

  const getFilteredGroupedCandidates = () => {
    let result = { ...processedData.grouped };

    if (selectedPosition !== "all") {
      const filtered = {};
      Object.entries(result).forEach(([position, positionCandidates]) => {
        if (position === selectedPosition) {
          filtered[position] = positionCandidates;
        }
      });
      result = filtered;
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      const filtered = {};
      Object.entries(result).forEach(([position, positionCandidates]) => {
        const matched = positionCandidates.filter((candidate) => {
          const user = candidate.user || candidate;
          const name =
            `${user?.first_name || ""} ${user?.last_name || ""}`.toLowerCase();
          const positionTitle = candidate.position?.title?.toLowerCase() || "";
          const partylist = candidate.partylist?.name?.toLowerCase() || "";
          return (
            name.includes(query) ||
            positionTitle.includes(query) ||
            partylist.includes(query)
          );
        });
        if (matched.length > 0) {
          filtered[position] = matched;
        }
      });
      result = filtered;
    }

    return result;
  };

  const filteredGrouped = getFilteredGroupedCandidates();

  const isLoading = electionsLoading || candidatesLoading;

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
        <Text className="text-gray-500 text-sm mt-4">
          Loading candidates...
        </Text>
      </View>
    );
  }

  // Show Comparison View
  if (showComparison) {
    return (
      <View className="flex-1 bg-gray-50">
        <View
          className="pt-5 pb-4 px-4"
          style={{ backgroundColor: getPrimaryColor() }}
        >
          <View className="flex-row items-center justify-between">
            <TouchableOpacity onPress={clearSelection} className="p-1">
              <Ionicons
                name="arrow-back"
                size={24}
                color={getSecondaryTextColor()}
              />
            </TouchableOpacity>
            <Text
              className="text-white text-lg font-bold"
              style={{ color: getPrimaryTextColor() }}
            >
              Compare Candidates
            </Text>
            <TouchableOpacity
              onPress={clearSelection}
              className="px-3 py-1.5 rounded-full"
              style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
            >
              <Text
                className="text-secondary-500 text-sm font-semibold"
                style={{ color: getSecondaryTextColor() }}
              >
                Clear
              </Text>
            </TouchableOpacity>
          </View>
          <Text
            className="text-primary-100 text-sm text-center mt-1"
            style={{ color: getPrimaryTextColor() }}
          >
            {selectedCandidates.length} candidates selected
          </Text>
        </View>

        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          <ComparisonView
            candidates={selectedCandidates}
            onClose={clearSelection}
            onViewProfile={handleCandidatePress}
          />
        </ScrollView>

        <View
          className="p-4 bg-white border-t border-gray-200"
          style={SHADOWS.md}
        >
          <TouchableOpacity
            className="rounded-xl py-3"
            style={{ backgroundColor: getPrimaryColor() }}
            onPress={clearSelection}
          >
            <Text
              className="text-white text-center font-semibold"
              style={{ color: getPrimaryTextColor() }}
            >
              Close Comparison
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Main Candidates List View
  return (
    <Animated.View className="flex-1 bg-gray-50" style={{ opacity: fadeAnim }}>
      {/* Header - Solid Color */}
      <View
        className="pt-5 pb-4 px-4"
        style={{ backgroundColor: getPrimaryColor() }}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <Text
              className="text-secondary-500 text-xs font-semibold tracking-wider uppercase"
              style={{ color: getSecondaryTextColor() }}
            >
              Meet Your Leaders
            </Text>
            <Text
              className="text-white text-2xl font-bold tracking-tight"
              style={{ color: getPrimaryTextColor() }}
            >
              Candidates
            </Text>
          </View>
          <View className="flex-row items-center">
            <TouchableOpacity
              className="w-10 h-10 rounded-full bg-white/20 items-center justify-center mr-2"
              onPress={onRefresh}
              disabled={isFetching}
            >
              <Ionicons
                name="refresh-outline"
                size={20}
                color={getSecondaryTextColor()}
              />
            </TouchableOpacity>
            <TouchableOpacity
              className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
              onPress={() => setShowFilterModal(true)}
            >
              <Ionicons
                name="filter-outline"
                size={20}
                color={getSecondaryTextColor()}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View className="mt-3">
          <View className="flex-row items-center bg-white/15 rounded-xl px-4 border border-white/20">
            <Ionicons
              name="search-outline"
              size={20}
              color={getSecondaryTextColor()}
            />
            <TextInput
              className="flex-1 py-3 ml-3 text-white text-base"
              placeholder="Search candidates..."
              placeholderTextColor={getPrimaryTextColor()}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{ color: getPrimaryTextColor() }}
            />
            {searchQuery !== "" && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color="rgba(255,255,255,0.5)"
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Election Selector */}
      <View className="bg-white py-3 px-4 border-b border-gray-100">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row">
            {elections.map((election) => (
              <TouchableOpacity
                key={election.election_id}
                className={`mr-2 px-4 py-2 rounded-full ${selectedElection === election.election_id.toString()
                    ? "bg-primary-600"
                    : "bg-gray-200"
                  }`}
                style={{
                  backgroundColor:
                    selectedElection === election.election_id.toString()
                      ? getPrimaryColor()
                      : "#e5e7eb",
                }}
                onPress={() => {
                  setSelectedElection(election.election_id.toString());
                  setSelectedPosition("all");
                  setIsComparisonMode(false);
                  setShowComparison(false);
                  setSelectedCandidates([]);
                }}
              >
                <Text
                  className={`text-sm ${selectedElection === election.election_id.toString()
                      ? "text-white"
                      : "text-gray-700"
                    }`}
                  style={{
                    color:
                      selectedElection === election.election_id.toString()
                        ? getPrimaryTextColor()
                        : COLORS.neutral[700],
                  }}
                >
                  {election.title.length > 20
                    ? election.title.substring(0, 20) + "..."
                    : election.title}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Comparison Mode Toggle */}
      <View className="bg-white px-4 py-3 border-b border-gray-100 flex-row items-center justify-between">
        <TouchableOpacity
          className={`flex-row items-center px-4 py-2 rounded-full ${isComparisonMode ? "bg-primary-600" : "bg-gray-100"
            }`}
          style={{
            backgroundColor: isComparisonMode ? getPrimaryColor() : "#f3f4f6",
          }}
          onPress={toggleComparisonMode}
        >
          <Ionicons
            name="git-compare-outline"
            size={16}
            color={
              isComparisonMode ? getPrimaryTextColor() : COLORS.neutral[600]
            }
          />
          <Text
            className={`ml-2 text-sm font-semibold ${isComparisonMode ? "text-white" : "text-gray-600"
              }`}
            style={{
              color: isComparisonMode
                ? getPrimaryTextColor()
                : COLORS.neutral[600],
            }}
          >
            {isComparisonMode ? "Exit Compare" : "Compare Candidates"}
          </Text>
        </TouchableOpacity>

        {isComparisonMode && (
          <View className="flex-row items-center">
            <Text className="text-xs text-gray-500 mr-2">
              {selectedCandidates.length}/3 selected
            </Text>
            <TouchableOpacity
              className={`px-4 py-2 rounded-full ${selectedCandidates.length >= 2 ? "bg-success" : "bg-gray-300"
                }`}
              style={{
                backgroundColor:
                  selectedCandidates.length >= 2 ? COLORS.success : "#d1d5db",
              }}
              onPress={startComparison}
              disabled={selectedCandidates.length < 2}
            >
              <Text className="text-white text-sm font-semibold">Compare</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {selectedPosition !== "all" && (
        <View className="bg-primary-50 px-4 py-2 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Ionicons name="filter" size={16} color={getPrimaryColor()} />
            <Text
              className="text-primary-600 text-sm ml-2"
              style={{ color: getPrimaryColor() }}
            >
              Filter: {selectedPosition}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setSelectedPosition("all")}>
            <Ionicons name="close-circle" size={18} color={getPrimaryColor()} />
          </TouchableOpacity>
        </View>
      )}

      <View className="px-4 py-3 flex-row justify-between items-center">
        <Text className="text-gray-500 text-xs">
          {Object.values(filteredGrouped).reduce(
            (sum, arr) => sum + arr.length,
            0,
          )}{" "}
          candidates found
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-4"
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
        {Object.entries(filteredGrouped).length > 0 ? (
          Object.entries(filteredGrouped).map(
            ([position, positionCandidates]) => (
              <PositionGroup
                key={position}
                position={position}
                candidates={positionCandidates}
                onCandidatePress={handleCandidatePress}
                selectedCandidates={selectedCandidates}
                onSelectCandidate={toggleCandidateSelection}
                showSelect={isComparisonMode}
                isComparisonMode={isComparisonMode}
              />
            ),
          )
        ) : (
          <View className="items-center justify-center py-16">
            <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
              <Ionicons
                name="people-outline"
                size={40}
                color={COLORS.neutral[400]}
              />
            </View>
            <Text className="text-gray-600 font-medium text-center">
              No candidates found
            </Text>
            <Text className="text-gray-400 text-sm text-center mt-1">
              {searchQuery
                ? "Try a different search term"
                : "No candidates available for this election"}
            </Text>
          </View>
        )}
      </ScrollView>

      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        positions={processedData.positions}
        selectedPosition={selectedPosition}
        onSelect={setSelectedPosition}
      />
    </Animated.View>
  );
};

export default CandidateComparisonScreen;