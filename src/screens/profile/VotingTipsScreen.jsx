// src/screens/profile/VotingTipsScreen.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp, ScaleIn } from "../../components/common/Animations";

const VotingTipsScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const [step, setStep] = useState(0);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () => {
    return theme.solid?.primary || theme.primary[800] || "#1a237e";
  };

  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  const tutorialSteps = [
    {
      title: "Elections Screen",
      description:
        "This is where you see all available elections. Tap on any election to view details.",
      icon: "checkbox-outline",
      color: getPrimaryColor(),
      tips: [
        "Ongoing elections are highlighted in green",
        "Upcoming elections show the start date",
        "Ended elections show final results",
      ],
    },
    {
      title: "Election Details",
      description:
        "View all positions and candidates running for this election.",
      icon: "information-circle-outline",
      color: "#8b5cf6",
      tips: [
        "Tap on any candidate to see their full profile",
        "Check the candidate's platform and qualifications",
        "See which partylist they belong to",
      ],
    },
    {
      title: "Candidates Screen",
      description: "Browse all candidates across different positions.",
      icon: "people-outline",
      color: COLORS.success,
      tips: [
        "Use the search bar to find specific candidates",
        "Filter by position category",
        "Tap on a candidate to learn more about them",
      ],
    },
    {
      title: "Compare Candidates",
      description: "Compare up to 3 candidates side by side.",
      icon: "git-compare-outline",
      color: COLORS.warning,
      tips: [
        "Select candidates you want to compare",
        "View platforms and qualifications side by side",
        "Make informed voting decisions",
      ],
    },
    {
      title: "Voting Screen",
      description: "Cast your vote for each position.",
      icon: "checkmark-done-outline",
      color: COLORS.error,
      tips: [
        "Select one candidate per position",
        "Review all selections before submitting",
        "Votes cannot be changed after submission",
      ],
    },
    {
      title: "Live Results",
      description: "Watch election results in real-time.",
      icon: "bar-chart-outline",
      color: "#06b6d4",
      tips: [
        "Results update automatically",
        "See vote counts per candidate",
        "Final results are shown after election ends",
      ],
    },
  ];

  const currentStep = tutorialSteps[step];
  const progress = ((step + 1) / tutorialSteps.length) * 100;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [step]);

  const handleNext = () => {
    if (step < tutorialSteps.length - 1) {
      setStep(step + 1);
    } else {
      navigation.goBack();
    }
  };

  const handlePrevious = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  return (
    <View className="flex-1 bg-gray-50">
      <View
        className="pt-5 pb-4 px-4"
        style={{ backgroundColor: getPrimaryColor() }}
      >
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-3 p-1"
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={getSecondaryTextColor()}
            />
          </TouchableOpacity>
          <Text
            className="text-xl font-bold flex-1"
            style={{ color: getPrimaryTextColor() }}
          >
            Voting Tips
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View className="bg-white px-4 pt-3 pb-2" style={SHADOWS.sm}>
        <View className="flex-row justify-between mb-1">
          <Text className="text-sm text-gray-500">
            Step {step + 1} of {tutorialSteps.length}
          </Text>
          <Text className="text-sm text-gray-500">{Math.round(progress)}%</Text>
        </View>
        <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <Animated.View
            className="h-full rounded-full"
            style={{
              width: progressAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ["0%", "100%"],
              }),
              backgroundColor: getPrimaryColor(),
            }}
          />
        </View>
      </View>

      {/* Content */}
      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        <ScaleIn>
          <View className="bg-white rounded-xl p-6 mb-4" style={SHADOWS.md}>
            <View className="items-center mb-4">
              <View
                className="w-20 h-20 rounded-full items-center justify-center mb-3"
                style={{ backgroundColor: `${currentStep.color}15` }}
              >
                <Ionicons
                  name={currentStep.icon}
                  size={40}
                  color={currentStep.color}
                />
              </View>
              <Text className="text-xl font-bold text-gray-800 text-center">
                {currentStep.title}
              </Text>
              <Text className="text-gray-600 text-center mt-2 leading-5">
                {currentStep.description}
              </Text>
            </View>
          </View>
        </ScaleIn>

        <FadeInUp delay={100}>
          <View className="bg-primary-50 rounded-xl p-4 mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons
                name="bulb-outline"
                size={20}
                color={getPrimaryColor()}
              />
              <Text className="text-primary-800 font-semibold ml-2">
                Tips & Tricks
              </Text>
            </View>
            {currentStep.tips.map((tip, index) => (
              <View key={index} className="flex-row items-start mt-2">
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={COLORS.success}
                />
                <Text className="text-primary-700 text-sm ml-2 flex-1">
                  {tip}
                </Text>
              </View>
            ))}
          </View>
        </FadeInUp>

        <View className="flex-row mt-4 mb-8">
          <TouchableOpacity
            className={`flex-1 py-3 rounded-xl mr-2 ${step === 0 ? "bg-gray-300" : "bg-gray-600"}`}
            style={{
              backgroundColor:
                step === 0 ? COLORS.neutral[300] : COLORS.neutral[600],
            }}
            onPress={handlePrevious}
            disabled={step === 0}
          >
            <Text className="text-white text-center font-semibold">
              Previous
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-primary-600 py-3 rounded-xl ml-2"
            style={{ backgroundColor: getPrimaryColor() }}
            onPress={handleNext}
          >
            <Text
              className="text-white text-center font-semibold"
              style={{ color: getPrimaryTextColor() }}
            >
              {step === tutorialSteps.length - 1 ? "Finish" : "Next"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default VotingTipsScreen;
