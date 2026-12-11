// src/navigation/MainNavigator.jsx
import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import CustomTabBar from "../components/common/CustomTabBar";

import DashboardScreen from "../screens/dashboard/DashboardScreen";
import ElectionsListScreen from "../screens/elections/ElectionsListScreen";
import ElectionDetailsScreen from "../screens/elections/ElectionDetailsScreen";
import VotingScreen from "../screens/voting/VotingScreen";
import FaceVerifyModal from "../screens/voting/FaceVerifyModal";
import LiveResultsScreen from "../screens/elections/LiveResultsScreen";
import AllLiveResultsScreen from "../screens/elections/AllLiveResultsScreen";
import CandidateComparisonScreen from "../screens/candidates/CandidateComparisonScreen";
import CandidateProfileScreen from "../screens/candidates/CandidateProfileScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";
import SecurityScreen from "../screens/profile/SecurityScreen";
import AboutScreen from "../screens/profile/AboutScreen";
import VotingTipsScreen from "../screens/profile/VotingTipsScreen";
import CampaignScheduleScreen from "../screens/profile/CampaignScheduleScreen";
import VotingReceiptScreen from "../screens/profile/VotingReceiptScreen";
import TimelineScreen from "../screens/timeline/TimelineScreen";
import withSafeArea from "./withSafeArea";

// ✅ Every NON-tab screen is wrapped in a SafeAreaView (module level, so no
// remounts). Tab screens are NOT wrapped because CustomTabBar already
// handles the bottom spacing.
// Change the 2nd argument if a screen's background isn't white.
const ElectionDetails = withSafeArea(ElectionDetailsScreen);
const Voting = withSafeArea(VotingScreen);
const LiveResults = withSafeArea(LiveResultsScreen);
const AllLiveResults = withSafeArea(AllLiveResultsScreen);
const CandidateProfile = withSafeArea(CandidateProfileScreen);
const CampaignSchedule = withSafeArea(CampaignScheduleScreen);
const Security = withSafeArea(SecurityScreen);
const About = withSafeArea(AboutScreen);
const VotingTips = withSafeArea(VotingTipsScreen);
const VotingReceipt = withSafeArea(VotingReceiptScreen);

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const TabBarBackground = () => (
  <LinearGradient
    colors={["#1a237e", "#283593", "#1a237e"]}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 0 }}
    style={{ flex: 1 }}
  />
);

const MainTabs = () => (
  <Tab.Navigator
    tabBar={(props) => <CustomTabBar {...props} />}
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        let iconName;
        if (route.name === "Dashboard")
          iconName = focused ? "home" : "home-outline";
        else if (route.name === "Elections")
          iconName = focused ? "checkbox" : "checkbox-outline";
        else if (route.name === "Timeline")
          iconName = focused ? "chatbubbles" : "chatbubbles-outline";
        else if (route.name === "Candidates")
          iconName = focused ? "people" : "people-outline";
        else if (route.name === "Profile")
          iconName = focused ? "person" : "person-outline";
        return <Ionicons name={iconName} size={size} color={color} />;
      },
      tabBarActiveTintColor: "#ffd700",
      tabBarInactiveTintColor: "#9fa8da",
      tabBarStyle: {
        height: 60,
        paddingBottom: 8,
        paddingTop: 8,
        borderTopWidth: 0,
        elevation: 10,
      },
      tabBarBackground: TabBarBackground,
      headerShown: false,
      unmountOnBlur: false,
      lazy: false,
    })}
    backBehavior="history"
  >
    <Tab.Screen name="Dashboard" component={DashboardScreen} />
    <Tab.Screen name="Elections" component={ElectionsListScreen} />
    <Tab.Screen name="Timeline" component={TimelineScreen} />
    <Tab.Screen name="Candidates" component={CandidateComparisonScreen} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

const MainNavigator = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      lazy: false,
      animationTypeForReplace: "push",
    }}
  >
    <Stack.Screen name="MainTabs" component={MainTabs} />
    <Stack.Screen
      name="ElectionDetails"
      component={ElectionDetails}
      options={{ detachPreviousScreen: false }}
    />

    {/* ✅ VotingScreen - no camera; it opens FaceVerify once before the ballot,
        then asks for an OTP to submit. */}
    <Stack.Screen
      name="Voting"
      component={Voting}
      options={{
        detachPreviousScreen: false,
      }}
    />

    {/* One-time face check before voting. NOT wrapped in withSafeArea: it is a
        full-screen camera view that draws its own header. */}
    <Stack.Screen
      name="FaceVerify"
      component={FaceVerifyModal}
      options={{
        presentation: "modal",
        gestureEnabled: false,
        detachPreviousScreen: false,
      }}
    />

    <Stack.Screen name="LiveResults" component={LiveResults} />
    <Stack.Screen name="AllLiveResults" component={AllLiveResults} />
    <Stack.Screen name="CandidateProfile" component={CandidateProfile} />
    <Stack.Screen name="CampaignSchedule" component={CampaignSchedule} />
    <Stack.Screen name="Security" component={Security} />
    <Stack.Screen name="About" component={About} />
    <Stack.Screen name="Votingtips" component={VotingTips} />
    <Stack.Screen name="VotingReceipt" component={VotingReceipt} />
  </Stack.Navigator>
);

export default MainNavigator;
