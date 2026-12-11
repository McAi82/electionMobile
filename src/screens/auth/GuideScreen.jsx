// src/screens/auth/GuideScreen.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Animated,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { COLORS, SHADOWS } from "../../utils/theme";
import {
  FadeInUp,
  FadeInLeft,
  ScaleIn,
} from "../../components/common/Animations";

const GuideScreen = () => {
  const navigation = useNavigation();
  const [selectedCategory, setSelectedCategory] = useState("getting-started");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // ✅ Static theme colors (no theme dependency)
  const PRIMARY_COLOR = "#1a237e";
  const PRIMARY_LIGHT = "#3949ab";
  const SECONDARY_COLOR = "#ffc107";
  const TEXT_WHITE = "#ffffff";

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const categories = [
    {
      id: "getting-started",
      title: "Getting Started",
      icon: "rocket-outline",
      color: PRIMARY_COLOR,
      gradient: [PRIMARY_COLOR, PRIMARY_LIGHT],
    },
    {
      id: "voting",
      title: "How to Vote",
      icon: "checkbox-outline",
      color: COLORS.success,
      gradient: ["#10b981", "#059669"],
    },
    {
      id: "features",
      title: "Features",
      icon: "apps-outline",
      color: "#8b5cf6",
      gradient: ["#8b5cf6", "#6d28d9"],
    },
    {
      id: "security",
      title: "Security",
      icon: "shield-checkmark-outline",
      color: COLORS.error,
      gradient: ["#7d4745", "#5d1916"],
    },
    {
      id: "faq",
      title: "FAQ",
      icon: "help-circle-outline",
      color: COLORS.warning,
      gradient: ["#c47e09", "#d97706"],
    },
  ];

  const content = {
    "getting-started": {
      title: "Getting Started",
      description: "Learn the basics of using the OCC Election System",
      sections: [
        {
          title: "Create Your Account",
          icon: "person-add-outline",
          steps: [
            "Your account is created by the school administration",
            "You will receive your login credentials via email",
            "First-time users must register their face for security",
          ],
        },
        {
          title: "Login Process",
          icon: "log-in-outline",
          steps: [
            "Enter your school email and password",
            "Complete face verification (if enabled)",
            "You will be directed to your dashboard",
          ],
        },
        {
          title: "Navigate the App",
          icon: "compass-outline",
          steps: [
            "Dashboard - Overview and quick actions",
            "Elections - View all available elections",
            "Candidates - Browse candidate profiles",
            "Compare - Compare candidates side by side",
            "Profile - Manage your account settings",
          ],
        },
      ],
    },
    voting: {
      title: "How to Vote",
      description: "Step-by-step guide to casting your vote",
      sections: [
        {
          title: "Before You Vote",
          icon: "search-outline",
          steps: [
            "Research candidates thoroughly",
            "Read candidate platforms and qualifications",
            "Use the compare feature to evaluate options",
          ],
        },
        {
          title: "Cast Your Vote",
          icon: "checkmark-done-outline",
          steps: [
            "Go to Elections tab and select an ongoing election",
            "Choose your preferred candidate for each position",
            "Review all your selections carefully",
            'Click "Submit Vote" to finalize',
          ],
        },
        {
          title: "After Voting",
          icon: "receipt-outline",
          steps: [
            "You will receive a digital receipt via email",
            "Your vote is final and cannot be changed",
            "View live results as votes are counted",
          ],
        },
      ],
    },
    features: {
      title: "App Features",
      description: "Explore all the features available",
      sections: [
        {
          title: "Candidate Comparison",
          icon: "git-compare-outline",
          steps: [
            "Select up to 3 candidates to compare",
            "View platforms side by side",
            "Compare qualifications and experience",
            "Make informed voting decisions",
          ],
        },
        {
          title: "Live Results",
          icon: "bar-chart-outline",
          steps: [
            "Real-time vote counting",
            "See vote distribution per position",
            "Track voter turnout",
            "Final results after election ends",
          ],
        },
        {
          title: "Face Recognition",
          icon: "scan-outline",
          steps: [
            "Enhanced security for mobile voting",
            "Quick and easy verification",
            "Protects your vote from fraud",
            "Register once, use for all elections",
          ],
        },
      ],
    },
    security: {
      title: "Security & Privacy",
      description: "How we protect your data and vote",
      sections: [
        {
          title: "Data Protection",
          icon: "lock-closed-outline",
          steps: [
            "End-to-end encryption for all votes",
            "Secure authentication system",
            "Regular security audits",
            "Compliance with data privacy laws",
          ],
        },
        {
          title: "Vote Anonymity",
          icon: "eye-off-outline",
          steps: [
            "Your vote is completely anonymous",
            "No one can see who you voted for",
            "Results are displayed without voter identity",
            "Audit trail without personal information",
          ],
        },
        {
          title: "Account Security",
          icon: "shield-checkmark-outline",
          steps: [
            "Use a strong, unique password",
            "Enable face recognition for extra security",
            "Never share your login credentials",
            "Logout after each session",
          ],
        },
      ],
    },
    faq: {
      title: "Frequently Asked Questions",
      description: "Common questions and answers",
      sections: [
        {
          title: "Can I change my vote after submitting?",
          icon: "help-circle-outline",
          steps: [
            "No, votes are final once submitted to ensure election integrity.",
          ],
        },
        {
          title: "What if I forget my password?",
          icon: "help-circle-outline",
          steps: [
            'Use the "Forgot Password" feature on the login screen to reset it via email.',
          ],
        },
        {
          title: "Is my vote really anonymous?",
          icon: "help-circle-outline",
          steps: [
            "Yes, the system separates your identity from your vote. No one can trace a vote back to you.",
          ],
        },
        {
          title: "Can I vote on both web and mobile?",
          icon: "help-circle-outline",
          steps: [
            "Yes, but you can only vote once per election regardless of platform.",
          ],
        },
        {
          title: "What if I face technical issues?",
          icon: "help-circle-outline",
          steps: [
            "Contact ADMIN at admin@occ.edu.ph or visit the ADMIN office for assistance.",
          ],
        },
        {
          title: "How do I know my vote was counted?",
          icon: "help-circle-outline",
          steps: [
            "You will receive a digital receipt via email after voting. You can also check your voting history in your profile.",
          ],
        },
        {
          title: "Do I need an internet connection to vote?",
          icon: "help-circle-outline",
          steps: [
            "Yes, a stable internet connection is required to access the system and cast your vote.",
          ],
        },
        {
          title: "What happens if the election is extended?",
          icon: "help-circle-outline",
          steps: [
            "The ADMIN will announce any changes to the election schedule through official channels and the app.",
          ],
        },
      ],
    },
  };

  const currentContent = content[selectedCategory];
  const currentCategory = categories.find((c) => c.id === selectedCategory);

  const renderCategoryCard = ({ item }) => (
    <TouchableOpacity
      onPress={() => setSelectedCategory(item.id)}
      className={`mr-3 px-4 py-3 rounded-xl flex-row items-center ${
        selectedCategory === item.id ? "bg-primary-600" : "bg-white"
      }`}
      style={{
        backgroundColor:
          selectedCategory === item.id ? PRIMARY_COLOR : "#ffffff",
        ...(selectedCategory === item.id ? {} : SHADOWS.sm),
      }}
      activeOpacity={0.8}
    >
      <Ionicons
        name={item.icon}
        size={18}
        color={selectedCategory === item.id ? SECONDARY_COLOR : item.color}
      />
      <Text
        className={`ml-2 font-semibold text-sm ${
          selectedCategory === item.id ? "text-white" : "text-gray-700"
        }`}
        style={{
          color:
            selectedCategory === item.id ? TEXT_WHITE : COLORS.neutral[700],
        }}
      >
        {item.title}
      </Text>
    </TouchableOpacity>
  );

  const renderSection = (section, index) => (
    <FadeInUp key={index} delay={index * 100}>
      <View
        className="bg-white rounded-xl mb-4 overflow-hidden"
        style={SHADOWS.md}
      >
        <View
          className="px-4 py-3"
          style={{
            backgroundColor: currentCategory?.gradient?.[0] || PRIMARY_COLOR,
          }}
        >
          <View className="flex-row items-center">
            <View className="w-8 h-8 rounded-full bg-white/20 items-center justify-center mr-3">
              <Ionicons name={section.icon} size={18} color={SECONDARY_COLOR} />
            </View>
            <Text className="text-white font-bold text-base flex-1">
              {section.title}
            </Text>
          </View>
        </View>

        <View className="p-4">
          {section.steps.map((step, stepIdx) => (
            <View key={stepIdx} className="flex-row items-start mb-3 last:mb-0">
              <View className="w-6 h-6 rounded-full bg-blue-50 items-center justify-center mr-3 mt-0.5">
                <Text className="text-blue-600 text-xs font-bold">
                  {stepIdx + 1}
                </Text>
              </View>
              <Text className="text-gray-600 flex-1 text-sm leading-5">
                {step}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </FadeInUp>
  );

  return (
    <Animated.View className="flex-1 bg-gray-50" style={{ opacity: fadeAnim }}>
      {/* Header */}
      <View
        className="pt-5 pb-6 px-4"
        style={{ backgroundColor: PRIMARY_COLOR }}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-yellow-400 text-xs font-semibold tracking-wider uppercase">
              Help & Support
            </Text>
            <Text className="text-white text-2xl font-bold tracking-tight">
              User Guide
            </Text>
            <Text className="text-blue-200 text-sm mt-1">
              Everything you need to know about voting
            </Text>
          </View>
          <View className="w-12 h-12 rounded-full bg-white/20 items-center justify-center">
            <Ionicons name="book-outline" size={24} color={SECONDARY_COLOR} />
          </View>
        </View>
      </View>

      {/* Categories */}
      <View
        className="bg-white py-4 border-b border-gray-100"
        style={SHADOWS.sm}
      >
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          renderItem={renderCategoryCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        />
      </View>

      {/* Content */}
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Hero Section */}
        <View className="px-4 pt-6 pb-2">
          <ScaleIn>
            <View
              className="rounded-2xl p-6"
              style={{
                backgroundColor:
                  currentCategory?.gradient?.[0] || PRIMARY_COLOR,
                ...SHADOWS.lg,
              }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-yellow-400 text-xs font-semibold uppercase tracking-wider mb-1">
                    Guide
                  </Text>
                  <Text className="text-white text-2xl font-bold">
                    {currentContent.title}
                  </Text>
                  <Text className="text-blue-100 text-sm mt-2 leading-5">
                    {currentContent.description}
                  </Text>
                </View>
                <View className="w-16 h-16 rounded-full bg-white/20 items-center justify-center ml-4">
                  <Ionicons
                    name={currentCategory?.icon}
                    size={32}
                    color={SECONDARY_COLOR}
                  />
                </View>
              </View>
            </View>
          </ScaleIn>
        </View>

        {/* Sections */}
        <View className="px-4 pb-6">
          {currentContent.sections.map((section, index) =>
            renderSection(section, index),
          )}
        </View>

        {/* Quick Links */}
        <View className="px-4 mb-6">
          <FadeInUp delay={500}>
            <View className="bg-white rounded-xl p-4" style={SHADOWS.md}>
              <View className="flex-row items-center mb-3">
                <Ionicons name="link-outline" size={18} color={PRIMARY_COLOR} />
                <Text className="text-gray-800 font-semibold ml-2">
                  Quick Links
                </Text>
              </View>
              <View className="flex-row flex-wrap">
                <TouchableOpacity
                  className="rounded-full px-3 py-2 mr-2 mb-2 flex-row items-center"
                  style={{ backgroundColor: `${PRIMARY_COLOR}15` }}
                  onPress={() => setSelectedCategory("getting-started")}
                >
                  <Ionicons
                    name="rocket-outline"
                    size={14}
                    color={PRIMARY_COLOR}
                  />
                  <Text
                    className="text-xs ml-1"
                    style={{ color: PRIMARY_COLOR }}
                  >
                    Getting Started
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="rounded-full px-3 py-2 mr-2 mb-2 flex-row items-center"
                  style={{ backgroundColor: `${PRIMARY_COLOR}15` }}
                  onPress={() => setSelectedCategory("voting")}
                >
                  <Ionicons
                    name="checkbox-outline"
                    size={14}
                    color={PRIMARY_COLOR}
                  />
                  <Text
                    className="text-xs ml-1"
                    style={{ color: PRIMARY_COLOR }}
                  >
                    How to Vote
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="rounded-full px-3 py-2 mr-2 mb-2 flex-row items-center"
                  style={{ backgroundColor: `${PRIMARY_COLOR}15` }}
                  onPress={() => setSelectedCategory("faq")}
                >
                  <Ionicons
                    name="help-circle-outline"
                    size={14}
                    color={PRIMARY_COLOR}
                  />
                  <Text
                    className="text-xs ml-1"
                    style={{ color: PRIMARY_COLOR }}
                  >
                    FAQ
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="rounded-full px-3 py-2 mr-2 mb-2 flex-row items-center"
                  style={{ backgroundColor: `${PRIMARY_COLOR}15` }}
                >
                  <Ionicons
                    name="play-circle-outline"
                    size={14}
                    color={PRIMARY_COLOR}
                  />
                  <Text
                    className="text-xs ml-1"
                    style={{ color: PRIMARY_COLOR }}
                  >
                    Interactive Tutorial
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </FadeInUp>
        </View>

        {/* Contact Footer */}
        <View className="px-4 mb-10">
          <FadeInUp delay={600}>
            <View
              className="bg-white rounded-xl p-5 items-center"
              style={SHADOWS.md}
            >
              <View className="w-12 h-12 rounded-full bg-blue-50 items-center justify-center mb-3">
                <Ionicons name="mail-outline" size={24} color={PRIMARY_COLOR} />
              </View>
              <Text className="text-gray-800 font-semibold text-center">
                Still need help?
              </Text>
              <Text className="text-gray-500 text-sm text-center mt-1">
                Contact the ADMIN for assistance
              </Text>
              <TouchableOpacity
                className="flex-row items-center mt-3"
                onPress={() => Linking.openURL("mailto:admin@occ.edu.ph")}
              >
                <Ionicons name="mail-outline" size={16} color={PRIMARY_COLOR} />
                <Text className="text-blue-600 font-semibold ml-1">
                  admin@occ.edu.ph
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-row items-center mt-2"
                onPress={() => Linking.openURL("tel:+63881234567")}
              >
                <Ionicons name="call-outline" size={16} color={PRIMARY_COLOR} />
                <Text className="text-blue-600 font-semibold ml-1">
                  (088) 123-4567
                </Text>
              </TouchableOpacity>
              <View className="flex-row items-center mt-3 pt-3 border-t border-gray-100">
                <Ionicons
                  name="time-outline"
                  size={12}
                  color={COLORS.neutral[400]}
                />
                <Text className="text-gray-400 text-[10px] ml-1">
                  Mon-Fri, 8:00 AM - 5:00 PM
                </Text>
              </View>
            </View>
          </FadeInUp>
        </View>
      </ScrollView>
    </Animated.View>
  );
};

export default GuideScreen;
