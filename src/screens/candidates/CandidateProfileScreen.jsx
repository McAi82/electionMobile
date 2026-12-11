// src/screens/candidates/CandidateProfileScreen.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import { getUserPhotoUrl } from "../../utils/photo";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp, ScaleIn } from "../../components/common/Animations";
import { getBaseUrl } from "../../config/api";
import { useCandidate } from "../../hooks/useCandidates";

// ============================================================
// ✅ Helper Functions
// ============================================================
const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${getBaseUrl}${path}`;
};

const getCourseDisplay = (candidate) => {
  if (!candidate) return "Not specified";

  if (candidate.user?.course) {
    if (typeof candidate.user.course === "object") {
      return (
        candidate.user.course.course_code ||
        candidate.user.course.course_name ||
        "Not specified"
      );
    }
    if (typeof candidate.user.course === "string") {
      return candidate.user.course;
    }
  }

  if (candidate.course) {
    if (typeof candidate.course === "object") {
      return (
        candidate.course.course_code ||
        candidate.course.course_name ||
        "Not specified"
      );
    }
    if (typeof candidate.course === "string") {
      return candidate.course;
    }
  }

  return "Not specified";
};

const getYearLevel = (candidate) => {
  if (!candidate) return null;

  if (candidate.user?.year_level) {
    return candidate.user.year_level;
  }
  if (candidate.year_level) {
    return candidate.year_level;
  }

  return null;
};

// ============================================================
// ✅ Tab Button Component
// ============================================================
const TabButton = ({ title, active, onPress }) => {
  const { theme } = useTheme();
  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  return (
    <TouchableOpacity
      className={`flex-1 py-3 ${active ? "border-b-2 border-secondary-500" : ""}`}
      onPress={onPress}
      style={{
        borderBottomColor: active ? getSecondaryTextColor() : "transparent",
      }}
    >
      <Text
        className={`text-center font-semibold ${active ? "text-secondary-500" : "text-gray-500"}`}
        style={{
          color: active ? getSecondaryTextColor() : COLORS.neutral[500],
        }}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
};

// ============================================================
// ✅ Info Row Component
// ============================================================
const InfoRow = ({ icon, label, value }) => {
  const { theme } = useTheme();
  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  return (
    <View className="flex-row items-center py-3 border-b border-gray-100">
      <View
        className="w-10 h-10 rounded-full items-center justify-center mr-3"
        style={{ backgroundColor: `${getPrimaryColor()}15` }}
      >
        <Ionicons name={icon} size={20} color={getPrimaryColor()} />
      </View>
      <View className="flex-1">
        <Text className="text-xs text-gray-500">{label}</Text>
        <Text className="text-sm text-gray-800 font-medium">
          {value || "Not provided"}
        </Text>
      </View>
    </View>
  );
};

// ============================================================
// ✅ Main Component - Using TanStack Query
// ============================================================
const CandidateProfileScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { id, _t } = route.params || {};
  const [activeTab, setActiveTab] = useState("platform");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryLightColor = () => {
    return theme.solid?.primaryLight || theme.primary[600] || "#3949ab";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  // ✅ Validate ID
  useEffect(() => {
    console.log(
      "📱 [CandidateProfile] Screen mounted with params:",
      route.params,
    );
    console.log("📱 [CandidateProfile] ID received:", id);

    if (!id) {
      console.warn("⚠️ [CandidateProfile] No ID provided in route params");
      Alert.alert("Error", "Candidate ID is missing. Please try again.", [
        { text: "Go Back", onPress: () => navigation.goBack() },
      ]);
    }
  }, [id, route.params]);

  // ✅ TanStack Query - Get candidate details
  const {
    data: candidate,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useCandidate(id, {
    enabled: !!id,
    retry: 2,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000,
  });

  // ✅ Log the fetched data
  useEffect(() => {
    if (candidate) {
      console.log("✅ [CandidateProfile] Candidate loaded:", {
        id: candidate.candidate_id || candidate.user_id,
        name: `${candidate.first_name || candidate.user?.first_name} ${candidate.last_name || candidate.user?.last_name}`,
        position: candidate.position?.title,
      });
    }
    if (isError) {
      console.error("❌ [CandidateProfile] Candidate fetch error:", error);
    }
  }, [candidate, isError, error]);

  // ✅ Animate on mount
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  // ✅ Pull-to-refresh handler
  const onRefresh = () => {
    console.log("🔄 [CandidateProfile] Manual refresh triggered");
    refetch();
  };

  const profilePhoto = useMemo(() => {
    const fromUser = getUserPhotoUrl(candidate?.user || candidate);
    if (fromUser) return fromUser;
    return getImageUrl(candidate?.photo_url);
  }, [candidate]);

  const courseDisplay = useMemo(() => {
    return getCourseDisplay(candidate);
  }, [candidate]);

  const yearLevel = useMemo(() => {
    return getYearLevel(candidate);
  }, [candidate]);

  const firstName = candidate?.first_name || candidate?.user?.first_name || "";
  const lastName = candidate?.last_name || candidate?.user?.last_name || "";
  const positionTitle = candidate?.position?.title || "";
  const partylistName = candidate?.partylist?.name || null;
  const platform = candidate?.platform || "No platform information provided.";
  const qualifications =
    candidate?.qualifications || "No qualification information provided.";
  const email = candidate?.email || candidate?.user?.email || "";
  const studentId = candidate?.id_no || candidate?.user?.id_no || "";

  const initials =
    `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();

  // ✅ Loading state
  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
        <Text className="text-gray-500 text-sm mt-4">
          Loading candidate profile...
        </Text>
      </View>
    );
  }

  // ✅ Error / Not found state
  if (!candidate || isError) {
    return (
      <View className="flex-1 items-center justify-center p-6 bg-gray-50">
        <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
          <Ionicons
            name="person-outline"
            size={50}
            color={COLORS.neutral[400]}
          />
        </View>
        <Text className="text-gray-600 font-medium text-center">
          Candidate not found
        </Text>
        <Text className="text-gray-400 text-sm text-center mt-2">
          The candidate you're looking for may have been removed or the ID is
          invalid.
        </Text>
        <View className="flex-row mt-6 space-x-3">
          <TouchableOpacity
            className="bg-primary-600 px-6 py-2 rounded-full"
            style={{ backgroundColor: getPrimaryColor() }}
            onPress={() => {
              console.log("🔄 [CandidateProfile] Retry button pressed");
              refetch();
            }}
          >
            <Text
              className="text-white font-semibold"
              style={{ color: getPrimaryTextColor() }}
            >
              Retry
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="bg-gray-300 px-6 py-2 rounded-full"
            onPress={() => {
              console.log("🔙 [CandidateProfile] Go Back button pressed");
              navigation.goBack();
            }}
          >
            <Text className="text-gray-700 font-semibold">Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <Animated.ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
      style={{ opacity: fadeAnim }}
    >
      {/* Header with Image - Solid Color */}
      <View
        className="pt-5 pb-8 items-center"
        style={{ backgroundColor: getPrimaryColor() }}
      >
        <View className="flex-row items-center justify-between w-full px-4">
          <TouchableOpacity
            onPress={() => {
              console.log("🔙 [CandidateProfile] Back button pressed");
              navigation.goBack();
            }}
            className="p-2"
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={getSecondaryTextColor()}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onRefresh}
            className="p-2"
            disabled={isFetching}
          >
            <Ionicons
              name="refresh-outline"
              size={24}
              color={getSecondaryTextColor()}
            />
          </TouchableOpacity>
        </View>

        <ScaleIn>
          <View className="w-32 h-32 rounded-full bg-white items-center justify-center overflow-hidden border-4 border-secondary-500 shadow-lg">
            {profilePhoto ? (
              <Image source={{ uri: profilePhoto }} className="w-full h-full" />
            ) : (
              <View
                className="w-full h-full items-center justify-center"
                style={{ backgroundColor: getPrimaryLightColor() }}
              >
                <Text
                  className="text-white text-3xl font-bold"
                  style={{ color: getPrimaryTextColor() }}
                >
                  {initials}
                </Text>
              </View>
            )}
          </View>
        </ScaleIn>

        <Text
          className="text-white text-2xl font-bold mt-4"
          style={{ color: getPrimaryTextColor() }}
        >
          {firstName} {lastName}
        </Text>
        <Text
          className="text-secondary-500 text-base mt-1 font-semibold"
          style={{ color: getSecondaryTextColor() }}
        >
          Running for {positionTitle || "Position"}
        </Text>

        {partylistName && partylistName !== "Independent" && (
          <View className="flex-row items-center mt-2 bg-white/20 rounded-full px-3 py-1">
            <Ionicons
              name="flag-outline"
              size={14}
              color={getSecondaryTextColor()}
            />
            <Text
              className="text-secondary-500 ml-1 text-sm font-medium"
              style={{ color: getSecondaryTextColor() }}
            >
              {partylistName}
            </Text>
          </View>
        )}

        {/* Course and Year Badges */}
        <View className="flex-row mt-3">
          {courseDisplay !== "Not specified" && (
            <View className="bg-white/20 rounded-full px-3 py-1 mx-1">
              <Text
                className="text-white text-xs"
                style={{ color: getPrimaryTextColor() }}
              >
                {courseDisplay}
              </Text>
            </View>
          )}
          {yearLevel && (
            <View className="bg-white/20 rounded-full px-3 py-1 mx-1">
              <Text
                className="text-white text-xs"
                style={{ color: getPrimaryTextColor() }}
              >
                Year {yearLevel}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View className="flex-row bg-white px-4" style={SHADOWS.sm}>
        <TabButton
          title="Platform"
          active={activeTab === "platform"}
          onPress={() => setActiveTab("platform")}
        />
        <TabButton
          title="Qualifications"
          active={activeTab === "qualifications"}
          onPress={() => setActiveTab("qualifications")}
        />
        <TabButton
          title="Info"
          active={activeTab === "info"}
          onPress={() => setActiveTab("info")}
        />
      </View>

      {/* Tab Content */}
      <View className="p-4">
        {activeTab === "platform" && (
          <FadeInUp>
            <View className="bg-white rounded-xl p-5" style={SHADOWS.md}>
              <View className="flex-row items-center mb-3">
                <View className="w-8 h-8 rounded-full bg-primary-100 items-center justify-center">
                  <Ionicons
                    name="document-text-outline"
                    size={18}
                    color={getPrimaryColor()}
                  />
                </View>
                <Text className="text-lg font-bold text-gray-800 ml-2">
                  Platform
                </Text>
              </View>
              <Text className="text-gray-700 leading-6">{platform}</Text>
            </View>
          </FadeInUp>
        )}

        {activeTab === "qualifications" && (
          <FadeInUp>
            <View className="bg-white rounded-xl p-5" style={SHADOWS.md}>
              <View className="flex-row items-center mb-3">
                <View className="w-8 h-8 rounded-full bg-primary-100 items-center justify-center">
                  <Ionicons
                    name="ribbon-outline"
                    size={18}
                    color={getPrimaryColor()}
                  />
                </View>
                <Text className="text-lg font-bold text-gray-800 ml-2">
                  Qualifications
                </Text>
              </View>
              <Text className="text-gray-700 leading-6">{qualifications}</Text>
            </View>
          </FadeInUp>
        )}

        {activeTab === "info" && (
          <FadeInUp>
            <View className="bg-white rounded-xl p-5" style={SHADOWS.md}>
              <View className="flex-row items-center mb-4">
                <View className="w-8 h-8 rounded-full bg-primary-100 items-center justify-center">
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={getPrimaryColor()}
                  />
                </View>
                <Text className="text-lg font-bold text-gray-800 ml-2">
                  Personal Information
                </Text>
              </View>

              <InfoRow
                icon="mail-outline"
                label="Email"
                value={email || "Not provided"}
              />
              <InfoRow
                icon="card-outline"
                label="Student ID"
                value={studentId || "Not provided"}
              />
              <InfoRow
                icon="school-outline"
                label="Course"
                value={courseDisplay}
              />
              {yearLevel && (
                <InfoRow
                  icon="calendar-outline"
                  label="Year Level"
                  value={`Year ${yearLevel}`}
                />
              )}
            </View>
          </FadeInUp>
        )}
      </View>

      {/* Footer Spacing */}
      <View className="h-8" />
    </Animated.ScrollView>
  );
};

export default CandidateProfileScreen;
