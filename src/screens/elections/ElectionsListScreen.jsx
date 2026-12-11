// src/screens/elections/ElectionsListScreen.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  TextInput,
  ScrollView,
  RefreshControl,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../contexts/ThemeContext";
import { electionAPI } from "../../api/elections";
import { extractArray } from "../../api/helpers";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp } from "../../components/common/Animations";

// ============================================================
// ✅ SBO Course Colors (Fixed - No Theme)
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

const getSboColor = (title) => {
  if (!title) return null;

  if (title.toLowerCase().includes("bsit")) return SBO_COURSE_COLORS["BSIT"];
  if (title.toLowerCase().includes("bsba")) return SBO_COURSE_COLORS["BSBA"];
  if (title.toLowerCase().includes("beed")) return SBO_COURSE_COLORS["BEED"];
  return null;
};

const getSboCourseName = (title) => {
  if (!title) return null;

  if (title.toLowerCase().includes("bsit")) return SBO_COURSE_NAMES["BSIT"];
  if (title.toLowerCase().includes("bsba")) return SBO_COURSE_NAMES["BSBA"];
  if (title.toLowerCase().includes("beed")) return SBO_COURSE_NAMES["BEED"];
  return null;
};

// ============================================================
// ✅ Election Card Component
// ============================================================
const ElectionCard = ({ item, onPress, index }) => {
  const { theme } = useTheme();
  const now = new Date();
  const start = new Date(item.voting_start);
  const end = new Date(item.voting_end);

  const isOngoing = now >= start && now <= end;
  const isUpcoming = now < start;
  const isEnded = now > end;

  const getStatusConfig = () => {
    if (isOngoing)
      return {
        label: "LIVE",
        color: COLORS.error,
        bg: "#ef444415",
        icon: "radio-button-on",
      };
    if (isUpcoming)
      return {
        label: "UPCOMING",
        color: COLORS.warning,
        bg: "#f59e0b15",
        icon: "time-outline",
      };
    return {
      label: "ENDED",
      color: COLORS.neutral[500],
      bg: "#6b728015",
      icon: "checkmark-done",
    };
  };

  const status = getStatusConfig();

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  // ✅ Determine card header color based on election type and course
  const getCardHeaderColor = () => {
    // CSG always uses theme primary color
    if (item.election_type === "CSG") {
      return getPrimaryColor();
    }

    // SBO - check if it's a specific course (FIXED: Use static colors, not theme)
    const sboColor = getSboColor(item.title);
    if (sboColor) {
      return sboColor;
    }

    // Fallback for other SBO
    return getPrimaryColor();
  };

  // ✅ Get course label for SBO
  const getCourseLabel = () => {
    if (item.election_type !== "SBO") return null;
    const courseName = getSboCourseName(item.title);
    if (courseName) {
      return courseName;
    }
    return "SBO";
  };

  const headerColor = getCardHeaderColor();
  const courseLabel = getCourseLabel();

  // ✅ Election year (from voting_start), shown in the card header
  const electionYear = isNaN(start.getTime()) ? null : start.getFullYear();

  return (
    <FadeInUp delay={index * 100}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        className="bg-white rounded-xl mb-4 overflow-hidden"
        style={SHADOWS.lg}
      >
        <View className="px-4 py-2" style={{ backgroundColor: headerColor }}>
          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center">
              <View className="w-6 h-6 rounded-full bg-white/20 items-center justify-center mr-2">
                <Ionicons name="ribbon-outline" size={14} color="white" />
              </View>
              <Text
                className="text-xs font-bold tracking-wider"
                style={{ color: "white" }}
              >
                {courseLabel || item.election_type}
                {electionYear ? `  •  ${electionYear}` : ""}
              </Text>
            </View>
            <View
              className="px-2 py-0.5 rounded-full"
              style={{ backgroundColor: status.bg }}
            >
              <Text
                className="text-[10px] font-bold"
                style={{ color: status.color }}
              >
                {status.label}
              </Text>
            </View>
          </View>
        </View>

        <View className="p-4">
          <Text className="font-bold text-gray-800 text-base mb-1">
            {item.title}
          </Text>
          <Text className="text-gray-500 text-xs" numberOfLines={2}>
            {item.description || "No description available"}
          </Text>

          <View className="flex-row items-center mt-3">
            <View className="flex-row items-center">
              <Ionicons
                name="calendar-outline"
                size={12}
                color={COLORS.neutral[400]}
              />
              <Text className="text-gray-400 text-[10px] ml-1">
                {new Date(item.voting_start).toLocaleDateString([], {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </Text>
            </View>
            <View className="w-1 h-1 bg-gray-300 rounded-full mx-2" />
            <View className="flex-row items-center">
              <Ionicons
                name="time-outline"
                size={12}
                color={COLORS.neutral[400]}
              />
              <Text className="text-gray-400 text-[10px] ml-1">
                {new Date(item.voting_start).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </FadeInUp>
  );
};

// ============================================================
// ✅ Filter Chip Component
// ============================================================
const FilterChip = ({ label, active, onPress }) => {
  const { theme } = useTheme();
  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };
  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";

  return (
    <TouchableOpacity
      onPress={onPress}
      className={`mr-2 px-4 py-2 rounded-full ${active ? "bg-primary-600" : "bg-white"}`}
      style={active ? { backgroundColor: getPrimaryColor() } : SHADOWS.sm}
    >
      <Text
        className={`text-sm font-medium ${active ? "text-white" : "text-gray-600"}`}
        style={{ color: active ? getPrimaryTextColor() : COLORS.neutral[600] }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

// ============================================================
// ✅ Main Component
// ============================================================
const ElectionsListScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const [elections, setElections] = useState([]);
  const [filteredElections, setFilteredElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // ✅ new
  const [activeFilter, setActiveFilter] = useState("all");
  // ✅ Year filter — the list shows the CURRENT year by default.
  const currentYear = new Date().getFullYear();
  const [yearFilter, setYearFilter] = useState(String(currentYear)); // or "all"
  const [searchQuery, setSearchQuery] = useState("");
  const headerFade = useRef(new Animated.Value(0)).current;

  const filters = [
    { id: "all", label: "All Elections" },
    { id: "CSG", label: "CSG" },
    { id: "SBO", label: "SBO" },
  ];

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  useEffect(() => {
    fetchElections();
    Animated.timing(headerFade, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    filterElections();
  }, [activeFilter, yearFilter, searchQuery, elections]);

  // ✅ Fetch elections — extracted so it can be called from refresh
  const fetchElections = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const response = await electionAPI.getAll();
      const electionsData = extractArray(response);
      setElections(electionsData);
      setFilteredElections(electionsData);
    } catch (error) {
      console.error("Failed to fetch elections:", error);
    } finally {
      setLoading(false);
      if (isRefresh) setRefreshing(false);
    }
  };

  // ✅ Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    fetchElections(true);
  }, []);

  const filterElections = () => {
    let filtered = [...elections];

    if (activeFilter !== "all") {
      filtered = filtered.filter((e) => e.election_type === activeFilter);
    }

    // Year filter (by voting_start year)
    if (yearFilter !== "all") {
      filtered = filtered.filter(
        (e) => new Date(e.voting_start).getFullYear() === Number(yearFilter),
      );
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (e) =>
          e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.description?.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    setFilteredElections(filtered);
  };

  // Years available in the data (always includes the current year)
  const yearOptions = [
    String(currentYear),
    ...Array.from(
      new Set(
        elections
          .map((e) => new Date(e.voting_start).getFullYear())
          .filter((y) => Number.isFinite(y) && y !== currentYear),
      ),
    )
      .sort((a, b) => b - a)
      .map(String),
    "all",
  ];

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <Animated.View style={{ opacity: headerFade }}>
        <View
          className="pt-5 pb-6 px-4"
          style={{ backgroundColor: getPrimaryColor() }}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Text
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: getSecondaryTextColor() }}
              >
                Student Elections
              </Text>
              <Text
                className="text-2xl font-bold tracking-tight"
                style={{ color: getPrimaryTextColor() }}
              >
                Elections
              </Text>
            </View>
            <View className="flex-row items-center">
              {/* ✅ Manual refresh button */}
              <TouchableOpacity
                className="w-10 h-10 rounded-full bg-white/20 items-center justify-center mr-2"
                onPress={onRefresh}
                disabled={refreshing}
              >
                <Ionicons
                  name="refresh-outline"
                  size={20}
                  color={getSecondaryTextColor()}
                />
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-row items-center bg-white/20 rounded-full px-3 py-2"
                onPress={() => navigation.navigate("AllLiveResults")}
              >
                <Ionicons
                  name="bar-chart-outline"
                  size={18}
                  color={getSecondaryTextColor()}
                />
                <Text
                  className="text-xs font-semibold ml-1"
                  style={{ color: getSecondaryTextColor() }}
                >
                  Live Results
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Search Bar */}
          <View className="mt-4">
            <View className="flex-row items-center bg-white/15 rounded-xl px-4 border border-white/20">
              <Ionicons
                name="search-outline"
                size={20}
                color={getSecondaryTextColor()}
              />
              <TextInput
                className="flex-1 py-3 ml-3 text-white text-base"
                placeholder="Search elections..."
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
      </Animated.View>

      {/* Filter Chips */}
      <View className="bg-white py-3 px-4 border-b border-gray-100">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row">
            {filters.map((filter) => (
              <FilterChip
                key={filter.id}
                label={filter.label}
                active={activeFilter === filter.id}
                onPress={() => setActiveFilter(filter.id)}
              />
            ))}
          </View>
        </ScrollView>

        {/* Year filter — current year first, then other years found in the data */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-2"
        >
          <View className="flex-row">
            {yearOptions.map((y) => (
              <FilterChip
                key={y}
                label={y === "all" ? "All Years" : y}
                active={yearFilter === y}
                onPress={() => setYearFilter(y)}
              />
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Results Count */}
      <View className="px-4 py-3">
        <Text className="text-gray-500 text-xs">
          {filteredElections.length}{" "}
          {filteredElections.length === 1 ? "election" : "elections"} found
        </Text>
      </View>

      {/* Elections List */}
      <FlatList
        data={filteredElections}
        keyExtractor={(item) => item.election_id.toString()}
        renderItem={({ item, index }) => (
          <ElectionCard
            item={item}
            index={index}
            onPress={() =>
              navigation.navigate("ElectionDetails", { id: item.election_id })
            }
          />
        )}
        contentContainerClassName="p-4 pb-8"
        showsVerticalScrollIndicator={false}
        // ✅ Pull-to-refresh
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={getPrimaryColor()}
            colors={[getPrimaryColor()]}
          />
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
              <Ionicons
                name="checkbox-outline"
                size={40}
                color={COLORS.neutral[400]}
              />
            </View>
            <Text className="text-gray-600 font-medium text-center">
              No elections found
            </Text>
            <Text className="text-gray-400 text-sm text-center mt-1">
              {searchQuery
                ? "Try a different search term"
                : "Check back later for new elections"}
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default ElectionsListScreen;