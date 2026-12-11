// src/screens/profile/ProfileScreen.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { authAPI } from "../../api/auth";
import { COLORS, SHADOWS } from "../../utils/theme";
import {
  FadeInUp,
  FadeInLeft,
  ScaleIn,
} from "../../components/common/Animations";
import { getBaseUrl } from "../../config/api";
import ThemeSelector from "../../components/common/ThemeSelector";
import { clearFaceStore } from "../../db/faceStore";

// ============================================================
// Menu Item
// ============================================================
const MenuItem = ({
  icon,
  title,
  value,
  onPress,
  showArrow = true,
  status,
  index,
}) => {
  const { theme } = useTheme();
  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";
  const getStatusColor = () => {
    if (status === "success") return COLORS.success;
    if (status === "warning") return COLORS.warning;
    return COLORS.neutral[500];
  };

  return (
    <FadeInLeft delay={index * 50}>
      <TouchableOpacity
        className="bg-white rounded-xl mb-3 flex-row items-center justify-between p-4"
        style={SHADOWS.sm}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View className="flex-row items-center flex-1">
          <View
            className="w-10 h-10 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: `${getPrimaryColor()}15` }}
          >
            <Ionicons name={icon} size={20} />
          </View>
          <View className="flex-1">
            <Text className="text-gray-800 font-medium text-base">{title}</Text>
            {value && (
              <Text className="text-gray-500 text-xs mt-0.5">{value}</Text>
            )}
          </View>
        </View>
        {showArrow ? (
          <Ionicons
            name="chevron-forward"
            size={20}
          />
        ) : status ? (
          <View
            className="px-2 py-1 rounded-full"
            style={{ backgroundColor: `${getStatusColor()}15` }}
          >
            <Text
              className="text-xs font-medium"
              style={{ color: getStatusColor() }}
            >
              {value}
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
    </FadeInLeft>
  );
};

// ============================================================
// Info Card
// ============================================================
const InfoCard = ({ icon, label, value }) => {
  const { theme } = useTheme();
  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  return (
    <View className="flex-row items-center py-3 border-b border-gray-100">
      <View
        className="w-10 h-10 rounded-full items-center justify-center mr-3"
        style={{ backgroundColor: `${getPrimaryColor()}15` }}
      >
        <Ionicons name={icon} size={20}/>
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
// Main
// ============================================================
const ProfileScreen = () => {
  const navigation = useNavigation();
  const { user, updateUser, logout } = useAuth();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [profileUser, setProfileUser] = useState(null);
  const [showThemeSelector, setShowThemeSelector] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoRefreshKey, setPhotoRefreshKey] = useState(0);
  const headerScale = useRef(new Animated.Value(0.9)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";
  const getPrimaryLightColor = () =>
    theme.solid?.primaryLight || theme.primary[600] || "#3949ab";
  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  useEffect(() => {
    fetchUserData();
    Animated.parallel([
      Animated.spring(headerScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const fetchUserData = async () => {
    try {
      const response = await authAPI.getMe();
      let userData = response.data;
      if (response.data?.user) userData = response.data.user;
      setProfileUser(userData);
      updateUser(userData);
    } catch (error) {
      console.error("Failed to fetch user data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", onPress: () => logout(), style: "destructive" },
    ]);
  };

  // ✅ Only profile_photo — no face capture fallback
  const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith("http")) {
      return `${path}?t=${photoRefreshKey}`;
    }
    const clean = path.startsWith("/") ? path : `/${path}`;
    return `${getBaseUrl()}${clean}?t=${photoRefreshKey}`;
  };

  const handleChangePhoto = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Permission Required",
          "We need access to your photos to change your profile picture.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Open Settings",
              onPress: () => {
                if (ImagePicker.openSettings) {
                  ImagePicker.openSettings();
                } else {
                  Alert.alert("Info", "Please enable photo access in Settings.");
                }
              },
            },
          ],
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      const formData = new FormData();
      const filename = asset.fileName || `profile_${Date.now()}.jpg`;
      const mimeType = asset.mimeType || "image/jpeg";

      formData.append("photo", {
        uri: asset.uri,
        name: filename,
        type: mimeType,
      });

      setUploadingPhoto(true);

      const response = await authAPI.uploadProfilePhoto(formData);

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Upload failed");
      }

      const newUrl = response.data.profile_photo;

      const updated = { ...(profileUser || user || {}), profile_photo: newUrl };
      setProfileUser(updated);
      updateUser(updated);
      setPhotoRefreshKey((k) => k + 1);

      Alert.alert("Success", "Profile photo updated!");
    } catch (error) {
      console.error("Change photo error:", error);
      Alert.alert(
        "Upload Failed",
        error.response?.data?.message ||
        error.message ||
        "Could not upload photo. Please try again.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  }, [profileUser, user, updateUser]);

  const handleRemovePhoto = useCallback(() => {
    Alert.alert("Remove Photo", "Remove your profile picture?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            setUploadingPhoto(true);
            await authAPI.deleteProfilePhoto();
            const updated = { ...(profileUser || user || {}), profile_photo: null };
            setProfileUser(updated);
            updateUser(updated);
            setPhotoRefreshKey((k) => k + 1);
          } catch (e) {
            Alert.alert("Error", "Failed to remove photo");
          } finally {
            setUploadingPhoto(false);
          }
        },
      },
    ]);
  }, [profileUser, user, updateUser]);

  const getCourseDisplay = () => {
    if (!profileUser) return "Not assigned";
    if (profileUser.course) {
      if (typeof profileUser.course === "object") {
        return (
          profileUser.course.course_code ||
          profileUser.course.course_name ||
          "Not assigned"
        );
      }
      if (typeof profileUser.course === "string") return profileUser.course;
    }
    return "Not assigned";
  };

  const profilePhoto = getImageUrl(profileUser?.profile_photo);
  const hasUploadedPhoto = !!profileUser?.profile_photo;

  const courseDisplay = getCourseDisplay();
  const firstName = profileUser?.first_name || "";
  const lastName = profileUser?.last_name || "";
  const email = profileUser?.email || "";
  const studentId = profileUser?.id_no || "";
  const yearLevel = profileUser?.year_level || "";
  const role = profileUser?.role || "";
  const isFaceRegistered = profileUser?.is_face_registered || false;

  const initials = `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();

  const menuItems = [
    { icon: "receipt-outline", title: "Voting Receipts", screen: "VotingReceipt" },
    { icon: "shield-outline", title: "Security", screen: "Security" },
    { icon: "calendar-outline", title: "Campaign Schedule", screen: "CampaignSchedule" },
    { icon: "school-outline", title: "Voting Tips", screen: "Votingtips" },
    {
      icon: "color-palette-outline",
      title: "Theme",
      screen: null,
      onPress: () => setShowThemeSelector(true),
    },
    { icon: "information-circle-outline", title: "About", screen: "About" },
  ];

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={getPrimaryColor()} />
        <Text className="text-gray-500 text-sm mt-4">Loading profile...</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView className="flex-1 bg-gray-50" showsVerticalScrollIndicator={false}>
        <Animated.View
          style={{ opacity: headerOpacity, transform: [{ scale: headerScale }] }}
        >
          <View
            className="pt-5 pb-8 items-center"
            style={{ backgroundColor: getPrimaryColor() }}
          >
            <View className="relative">
              <TouchableOpacity
                onPress={handleChangePhoto}
                disabled={uploadingPhoto}
                activeOpacity={0.85}
              >
                <View className="w-28 h-28 rounded-full bg-white items-center justify-center overflow-hidden border-4 border-secondary-500 shadow-lg">
                  {profilePhoto ? (
                    <Image
                      key={profilePhoto}
                      source={{ uri: profilePhoto }}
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
                        {initials}
                      </Text>
                    </View>
                  )}

                  {uploadingPhoto && (
                    <View className="absolute inset-0 bg-black/50 items-center justify-center">
                      <ActivityIndicator color="white" />
                    </View>
                  )}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleChangePhoto}
                disabled={uploadingPhoto}
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-secondary-500 items-center justify-center border-2 border-white"
                style={SHADOWS.sm}
              >
                <Ionicons name="camera" size={16} />
              </TouchableOpacity>

              {hasUploadedPhoto && !uploadingPhoto && (
                <TouchableOpacity
                  onPress={handleRemovePhoto}
                  className="absolute bottom-0 left-0 w-7 h-7 rounded-full bg-red-500 items-center justify-center border-2 border-white"
                  style={SHADOWS.sm}
                >
                  <Ionicons name="trash" size={12} />
                </TouchableOpacity>
              )}
            </View>

            <Text
              className="text-white text-xl font-bold mt-3"
              style={{ color: getPrimaryTextColor() }}
            >
              {firstName} {lastName}
            </Text>
            <Text className="text-sm mt-1" style={{ color: getPrimaryTextColor() }}>
              {email}
            </Text>

            <View className="flex-row mt-2">
              {courseDisplay !== "Not assigned" && (
                <View className="bg-white/20 rounded-full px-3 py-1 mx-1">
                  <Text className="text-white text-xs" style={{ color: getPrimaryTextColor() }}>
                    {courseDisplay}
                  </Text>
                </View>
              )}
              {yearLevel && (
                <View className="bg-white/20 rounded-full px-3 py-1 mx-1">
                  <Text className="text-white text-xs" style={{ color: getPrimaryTextColor() }}>
                    Year {yearLevel}
                  </Text>
                </View>
              )}
            </View>

            <View className="bg-secondary-500/30 rounded-full px-4 py-1 mt-3 border border-secondary-500/50">
              <Text
                className="text-secondary-500 text-xs font-bold tracking-wide"
                style={{ color: getSecondaryTextColor() }}
              >
                {role?.toUpperCase()}
              </Text>
            </View>
          </View>
        </Animated.View>

        <View className="px-4 mt-6">
          <View className="bg-white rounded-xl p-4" style={SHADOWS.md}>
            <View className="flex-row items-center mb-3">
              <View className="w-8 h-8 rounded-full bg-primary-100 items-center justify-center mr-2">
                <Ionicons name="person-outline" size={16} />
              </View>
              <Text className="text-lg font-bold text-gray-800">Personal Information</Text>
            </View>

            <InfoCard icon="mail-outline" label="Email" value={email || "Not provided"} />
            <InfoCard icon="card-outline" label="Student ID" value={studentId || "Not provided"} />
            <InfoCard icon="school-outline" label="Course" value={courseDisplay} />
            {yearLevel && (
              <InfoCard icon="calendar-outline" label="Year Level" value={`Year ${yearLevel}`} />
            )}
          </View>
        </View>

        <View className="px-4 mt-4">
          <Text className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-3">
            Account Settings
          </Text>
          {menuItems.map((item, index) => (
            <MenuItem
              key={item.title}
              icon={item.icon}
              title={item.title}
              onPress={item.onPress || (() => navigation.navigate(item.screen))}
              index={index + 3}
            />
          ))}
        </View>

        <View className="px-4 mt-2">
          <MenuItem
            icon="scan-outline"
            title="Face Recognition"
            value={isFaceRegistered ? "Registered" : "Not Registered"}
            status={isFaceRegistered ? "success" : "warning"}
            showArrow={false}
            index={7}
          />
        </View>

        <View className="px-4 mt-4 mb-8">
          <TouchableOpacity
            className="bg-error rounded-xl py-4 flex-row items-center justify-center"
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={20} color="white" />
            <Text className="text-white ml-2 font-semibold text-base">Logout</Text>
          </TouchableOpacity>
          {/* <TouchableOpacity
            onPress={async () => {
              await clearFaceStore();
              Alert.alert("Done", "Local face data cleared. You can register again.");
            }}
          >
            <Text>Clear Local Face Data</Text>
          </TouchableOpacity> */}
        </View>

        <View className="pb-8 items-center">
          <Text className="text-gray-400 text-xs">OCC Election System v1.0.0</Text>
        </View>
      </ScrollView>

      <ThemeSelector
        visible={showThemeSelector}
        onClose={() => setShowThemeSelector(false)}
      />
    </>
  );
};

export default ProfileScreen;