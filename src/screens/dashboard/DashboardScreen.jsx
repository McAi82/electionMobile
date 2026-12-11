// src/screens/dashboard/DashboardScreen.jsx
import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Animated,
  ActivityIndicator,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { useElections } from "../../hooks/useElections";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInDown, FadeInUp } from "../../components/common/Animations";
import { getCourseDisplay } from "../../utils/helpers";
import image from "../../../assets/occlogo.png";

// ============================================================
// ✅ Stat Card Component
// ============================================================
const StatCard = ({ title, value, icon, color, trend, delay = 0 }) => {
  const { theme } = useTheme();

  return (
    <FadeInDown delay={delay}>
      <View className="max-w-56 p-2">
        <View
          className="rounded-xl p-4"
          style={{
            backgroundColor: "#ffffff",
            ...SHADOWS.md,
          }}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-gray-500 text-xs mb-1">{title}</Text>
              <Text className="text-2xl font-bold text-gray-800">{value}</Text>
              {trend && (
                <View className="flex-row items-center mt-1">
                  <Ionicons
                    name={trend.isUp ? "trending-up" : "trending-down"}
                    size={12}
                    color={trend.isUp ? COLORS.success : COLORS.error}
                  />
                  <Text
                    className={`text-[10px] ml-0.5 ${trend.isUp ? "text-success" : "text-error"}`}
                  >
                    {trend.value}
                  </Text>
                </View>
              )}
            </View>
            <View
              className="w-10 h-10 rounded-full items-center justify-center"
              style={{ backgroundColor: `${color}15` }}
            >
              <Ionicons name={icon} size={20} color={color} />
            </View>
          </View>
        </View>
      </View>
    </FadeInDown>
  );
};

// ============================================================
// ✅ Quick Action Component
// ============================================================
const QuickAction = ({
  title,
  icon,
  colors,
  onPress,
  delay = 0,
  textColor = "#ffffff",
  iconColor,
}) => {
  const { theme } = useTheme();

  return (
    <FadeInDown delay={delay}>
      <View className="max-w-56 p-2">
        <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
          <View
            className="rounded-xl p-4 items-center"
            style={{
              backgroundColor: colors[0] || theme.solid?.primary || "#1a237e",
              ...SHADOWS.md,
            }}
          >
            <Ionicons name={icon} size={28} color={iconColor || textColor} />
            <Text
              className="mt-2 font-semibold text-sm"
              style={{ color: textColor }}
            >
              {title}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </FadeInDown>
  );
};

// ============================================================
// ✅ Election Card Component
// ============================================================
const ElectionCard = ({ election, onPress, delay = 0 }) => {
  const { theme } = useTheme();
  const now = new Date();
  const start = new Date(election.voting_start);
  const end = new Date(election.voting_end);

  const isOngoing = now >= start && now <= end;
  const isUpcoming = now < start;

  const getHeaderColor = () => {
    if (isOngoing) {
      return theme.solid?.primary || theme.primary[800] || "#1a237e";
    }
    return COLORS.neutral[700];
  };

  // Only the "ongoing" header uses the swappable theme color, so only that
  // case needs the theme's own contrast pick (e.g. dark navy on yellow).
  const getHeaderTextColor = () => {
    if (isOngoing) return (theme.text && theme.text.secondary) || "#ffc107";
    return "#fbbf24";
  };

  return (
    <FadeInUp delay={delay}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        className="bg-white rounded-xl mb-4 overflow-hidden"
        style={SHADOWS.lg}
      >
        <View
          className="px-4 py-2"
          style={{ backgroundColor: getHeaderColor() }}
        >
          <View className="flex-row justify-between items-center">
            <Text
              className="text-xs font-bold tracking-wider"
              style={{ color: getHeaderTextColor() }}
            >
              {election.election_type}
            </Text>
            <View
              className={`px-2 py-0.5 rounded-full ${isOngoing ? "bg-red-500" : "bg-gray-500"}`}
            >
              <Text className="text-white text-[10px] font-bold">
                {isOngoing ? "LIVE" : isUpcoming ? "UPCOMING" : "ENDED"}
              </Text>
            </View>
          </View>
        </View>
        <View className="p-4">
          <Text className="font-bold text-gray-800 text-base">
            {election.title}
          </Text>
          <Text className="text-gray-500 text-xs mt-1" numberOfLines={2}>
            {election.description}
          </Text>
          <View className="flex-row items-center mt-3">
            <Ionicons
              name="calendar-outline"
              size={12}
              color={COLORS.neutral[400]}
            />
            <Text className="text-gray-400 text-[10px] ml-1">
              {new Date(election.voting_start).toLocaleDateString()}
            </Text>
            <View className="w-1 h-1 bg-gray-300 rounded-full mx-2" />
            <Ionicons
              name="time-outline"
              size={12}
              color={COLORS.neutral[400]}
            />
            <Text className="text-gray-400 text-[10px] ml-1">
              {new Date(election.voting_start).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </FadeInUp>
  );
};

// ============================================================
// ✅ Main Component
// ============================================================
const DashboardScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const { data: elections = [], isLoading, refetch } = useElections();

  const stats = useMemo(() => {
    const now = new Date();
    let ongoing = 0;
    let upcoming = 0;
    let ended = 0;

    elections.forEach((election) => {
      const start = new Date(election.voting_start);
      const end = new Date(election.voting_end);

      if (now >= start && now <= end) {
        ongoing++;
      } else if (now < start) {
        upcoming++;
      } else {
        ended++;
      }
    });

    return {
      totalElections: elections.length,
      ongoingCount: ongoing,
      upcomingCount: upcoming,
      endedCount: ended,
    };
  }, [elections]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const courseDisplay = getCourseDisplay(user);

  const activeElections = elections.filter((e) => {
    const now = new Date();
    const start = new Date(e.voting_start);
    const end = new Date(e.voting_end);
    return now >= start && now <= end;
  });

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryLightColor = () => {
    return theme.solid?.primaryLight || theme.primary[600] || "#3949ab";
  };

  // theme.text.primary/secondary already flip to dark colors on the yellow
  // theme in theme.js — the hero header just wasn't using them before.
  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
        <Text className="text-gray-500 text-sm mt-4">Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={getPrimaryColor()}
        />
      }
    >
      {/* Hero Header - Solid Color */}
      <View
        style={{
          backgroundColor: getPrimaryColor(),
          paddingTop: 12,
          paddingBottom: 32,
          paddingHorizontal: 16,
        }}
      >
        <View className="flex-row justify-between items-start">
          <View className="flex-1">
            <Text
              className="text-sm font-semibold tracking-wide"
              style={{ color: getSecondaryTextColor() }}
            >
              {getGreeting()},
            </Text>
            <Text
              className="text-2xl font-bold mt-1"
              numberOfLines={1}
              style={{ color: getPrimaryTextColor() }}
            >
              {user?.first_name} {user?.last_name}
            </Text>
            <View
              className="rounded-full px-3 py-1 self-start mt-2 border"
              style={{
                backgroundColor: `${getSecondaryTextColor()}20`,
                borderColor: `${getSecondaryTextColor()}80`,
              }}
            >
              <Text
                className="text-xs font-bold tracking-wide"
                style={{ color: getSecondaryTextColor() }}
              >
                {user?.role?.toUpperCase()}
              </Text>
            </View>
          </View>
          <View className="w-14 h-14 rounded bg-blue-800 items-center justify-center border border-secondary-100 overflow-hidden">
            <Image source={image} className="w-12 h-12" resizeMode="cover" />
          </View>
        </View>

        {/* User Details */}
        <View className="mt-4 flex-row flex-wrap">
          {courseDisplay && (
            <View
              className="rounded-full px-3 py-1 mr-2 mb-2"
              style={{ backgroundColor: `${getPrimaryTextColor()}20` }}
            >
              <Text
                className="text-xs"
                style={{ color: getPrimaryTextColor() }}
              >
                {courseDisplay}
              </Text>
            </View>
          )}
          {user?.year_level && (
            <View
              className="rounded-full px-3 py-1 mr-2 mb-2"
              style={{ backgroundColor: `${getPrimaryTextColor()}20` }}
            >
              <Text
                className="text-xs"
                style={{ color: getPrimaryTextColor() }}
              >
                Year {user.year_level}
              </Text>
            </View>
          )}
        </View>

        {/* Decorative Element */}
        <View className="absolute bottom-0 right-4 opacity-10">
          <Ionicons name="ribbon-outline" size={80} color="white" />
        </View>
      </View>

      {/* Stats Section */}
      <View className="px-2 -mt-4">
        <View className="flex-row flex-wrap justify-around">
          <StatCard
            title="Total Elections"
            value={stats.totalElections}
            icon="checkbox-outline"
            color={getPrimaryColor()}
            delay={100}
          />
          <StatCard
            title="Ongoing"
            value={stats.ongoingCount}
            icon="radio-button-on"
            color={COLORS.error}
            trend={
              stats.ongoingCount > 0 ? { isUp: true, value: "Active" } : null
            }
            delay={150}
          />
          <StatCard
            title="Upcoming"
            value={stats.upcomingCount}
            icon="time-outline"
            color={COLORS.warning}
            delay={200}
          />
          <StatCard
            title="Ended"
            value={stats.endedCount}
            icon="checkmark-done-outline"
            color={COLORS.neutral[500]}
            delay={250}
          />
        </View>
      </View>

      {/* Quick Actions */}
      <View className="px-4 mt-4">
        <Text className="text-lg font-bold text-gray-800 mb-3">
          Quick Actions
        </Text>
        <View className="flex-row flex-wrap justify-center items-center">
          <QuickAction
            title="View Elections"
            icon="checkbox-outline"
            colors={[getPrimaryColor(), getPrimaryLightColor()]}
            onPress={() => navigation.navigate("Elections")}
            delay={100}
            textColor={getPrimaryTextColor()}
            iconColor={getSecondaryTextColor()}
          />
          <QuickAction
            title="View Candidates"
            icon="people-outline"
            colors={[COLORS.error, "#b91c1c"]}
            onPress={() => navigation.navigate("Candidates")}
            delay={150}
          />
          <QuickAction
            title="Live Results"
            icon="bar-chart-outline"
            colors={[COLORS.warning, "#d97706"]}
            onPress={() => navigation.navigate("AllLiveResults")}
            delay={200}
          />
          <QuickAction
            title="View Schedule"
            icon="calendar-outline"
            colors={[COLORS.success, "#059669"]}
            onPress={() => navigation.navigate("CampaignSchedule")}
            delay={250}
          />
        </View>
      </View>

      {/* Active Elections Section */}
      <View className="px-4 mt-6 pb-8">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-lg font-bold text-gray-800">
            Active Elections
          </Text>
          {activeElections.length > 0 && (
            <TouchableOpacity onPress={() => navigation.navigate("Elections")}>
              <Text className="text-primary-600 text-sm font-semibold">
                See All
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {activeElections.length > 0 ? (
          activeElections.slice(0, 3).map((election, index) => (
            <ElectionCard
              key={election.election_id}
              election={election}
              onPress={() =>
                navigation.navigate("ElectionDetails", {
                  id: election.election_id,
                })
              }
              delay={100 + index * 50}
            />
          ))
        ) : (
          <View
            className="bg-white rounded-xl p-8 items-center"
            style={SHADOWS.md}
          >
            <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-3">
              <Ionicons
                name="calendar-outline"
                size={32}
                color={COLORS.neutral[400]}
              />
            </View>
            <Text className="text-gray-600 font-medium text-center">
              No Active Elections
            </Text>
            <Text className="text-gray-400 text-sm text-center mt-1">
              Check back later for upcoming elections
            </Text>
          </View>
        )}
      </View>

      {/* Footer */}
      <View className="pb-8 items-center">
        <Text className="text-gray-400 text-xs">OCC Election System v1.0</Text>
      </View>
    </ScrollView>
  );
};

export default DashboardScreen;
