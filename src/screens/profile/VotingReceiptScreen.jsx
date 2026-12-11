// src/screens/profile/VotingReceiptScreen.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Animated,
  Clipboard,
  ToastAndroid,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp } from "../../components/common/Animations";
import { useVoteHistory, useReceipt, voteKeys } from "../../hooks/useVotes";
import { useQueryClient } from "@tanstack/react-query";

// ============================================================
// Location normaliser — accepts { location }, { vote_location },
// or flat { latitude, longitude } shapes (object or JSON string).
// ============================================================
const normalizeLocation = (...sources) => {
  for (const src of sources) {
    if (!src) continue;
    let raw = src.location ?? src.vote_location ?? src;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        continue;
      }
    }
    if (!raw || typeof raw !== "object") continue;
    const lat = Number(raw.latitude ?? raw.lat);
    const lng = Number(raw.longitude ?? raw.lng ?? raw.lon);
    if (raw.latitude == null && raw.lat == null) continue;
    if (!isFinite(lat) || !isFinite(lng)) continue;
    return { ...raw, latitude: lat, longitude: lng };
  }
  return null;
};

// ============================================================
// Receipt Card (list row)
// ============================================================
const ReceiptCard = ({ receipt, index, onPress }) => {
  const [copied, setCopied] = useState(false);
  const { theme } = useTheme();

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  const copyReceiptCode = (code) => {
    try {
      Clipboard.setString(code);
      setCopied(true);

      if (Platform.OS === "android") {
        ToastAndroid.show(`Copied: ${code}`, ToastAndroid.SHORT);
      }

      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
      Alert.alert("Error", "Failed to copy receipt code. Please try again.");
    }
  };

  return (
    <FadeInUp delay={index * 50}>
      <TouchableOpacity
        className="bg-white rounded-xl mb-3 overflow-hidden"
        style={SHADOWS.md}
        onPress={() => onPress(receipt)}
        activeOpacity={0.7}
      >
        <View className="p-4">
          <View className="flex-row justify-between items-start">
            <View className="flex-1">
              <Text className="font-bold text-gray-800 text-base">
                {receipt.election_title || "Election Receipt"}
              </Text>
              <View className="flex-row items-center mt-1">
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={COLORS.neutral[400]}
                />
                <Text className="text-gray-500 text-xs ml-1">
                  {new Date(receipt.voted_at).toLocaleDateString()}
                </Text>
              </View>
              <View className="flex-row items-center mt-0.5">
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={COLORS.neutral[400]}
                />
                <Text className="text-gray-500 text-xs ml-1">
                  {new Date(receipt.voted_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            </View>
            <View
              className="px-2 py-1 rounded-full flex-row items-center"
              style={{ backgroundColor: `${COLORS.success}20` }}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={12}
                color={COLORS.success}
              />
              <Text
                className="text-xs font-semibold ml-1"
                style={{ color: COLORS.success }}
              >
                Valid
              </Text>
            </View>
          </View>

          {receipt.receipt_code && (
            <View className="mt-3 pt-3 border-t border-gray-100">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-gray-400 text-[10px]">
                    Receipt Code
                  </Text>
                  <Text
                    className="text-sm font-mono font-bold"
                    style={{ color: "black" }}
                  >
                    {receipt.receipt_code}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => copyReceiptCode(receipt.receipt_code)}
                  className="bg-blue-50 rounded-lg px-3 py-1.5"
                >
                  <View className="flex-row items-center">
                    <Ionicons
                      name={copied ? "checkmark" : "copy-outline"}
                      size={16}
                      color={copied ? COLORS.success : getPrimaryColor()}
                    />
                    <Text
                      className={`ml-1 text-xs font-medium ${
                        copied ? "text-green-600" : "text-blue-600"
                      }`}
                      style={{ color: copied ? COLORS.success : "black" }}
                    >
                      {copied ? "Copied!" : "Copy"}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Vote location (if the history payload includes it) */}
          <LocationBlock location={normalizeLocation(receipt)} compact />
        </View>
      </TouchableOpacity>
    </FadeInUp>
  );
};

// ============================================================
// Location block — shared by header + per-vote
// ============================================================
const LocationBlock = ({ location, compact = false, showEmpty = false }) => {
  if (!location || location.latitude == null || location.longitude == null) {
    if (!showEmpty) return null;
    return (
      <View className="bg-gray-50 rounded-xl p-4 mb-3 border border-gray-200">
        <View className="flex-row items-center">
          <Ionicons
            name="location-outline"
            size={16}
            color={COLORS.neutral[400]}
          />
          <Text className="text-xs font-semibold text-gray-500 ml-1">
            Vote Location
          </Text>
        </View>
        <Text className="text-xs text-gray-400 mt-1">
          Location was not recorded for this vote.
        </Text>
      </View>
    );
  }

  const lat = Number(location.latitude);
  const lng = Number(location.longitude);
  const accuracy =
    location.accuracy != null && !isNaN(Number(location.accuracy))
      ? Math.round(Number(location.accuracy))
      : null;

  if (isNaN(lat) || isNaN(lng)) return null;

  if (compact) {
    return (
      <View className="flex-row items-center mt-1">
        <Ionicons
          name="location-outline"
          size={10}
          color={COLORS.neutral[400]}
        />
        <Text className="text-[10px] text-gray-400 ml-1">
          {lat.toFixed(5)}, {lng.toFixed(5)}
          {accuracy != null ? ` (±${accuracy}m)` : ""}
        </Text>
      </View>
    );
  }

  return (
    <View className="bg-blue-50 rounded-xl p-4 mb-3 border border-blue-100">
      <View className="flex-row items-center mb-1">
        <Ionicons name="location" size={16} color="#1a237e" />
        <Text className="text-xs font-semibold text-blue-900 ml-1">
          Vote Location
        </Text>
      </View>
      <Text className="text-sm text-blue-900 font-mono">
        {lat.toFixed(6)}, {lng.toFixed(6)}
      </Text>
      {accuracy != null && (
        <Text className="text-xs text-blue-700 mt-0.5">
          Accuracy: ±{accuracy} m
        </Text>
      )}
      {location.address ? (
        <Text className="text-xs text-blue-700 mt-0.5">{location.address}</Text>
      ) : null}
      {location.source ? (
        <Text className="text-[10px] text-blue-500 mt-1 uppercase">
          Source: {location.source}
        </Text>
      ) : null}
    </View>
  );
};

// ============================================================
// Vote row renderer
// ============================================================
const VoteRow = ({ vote, index, total, headerLocation }) => {
  const isAbstain =
    vote.abstained === true ||
    vote.candidate_id === null ||
    vote.candidate_id === undefined;

  // Only render per-vote location if it differs from the header
  // (avoids duplicating the same coordinates on every row).
  const perVoteLocation =
    vote.location &&
    (!headerLocation ||
      vote.location.latitude !== headerLocation.latitude ||
      vote.location.longitude !== headerLocation.longitude)
      ? vote.location
      : null;

  const positionTitle =
    vote.position ||
    vote.position?.title ||
    (typeof vote.position === "string" ? vote.position : null) ||
    "Unknown Position";

  if (isAbstain) {
    return (
      <View
        className={`py-3 ${index !== total - 1 ? "border-b border-gray-100" : ""}`}
      >
        <View className="flex-row justify-between items-center">
          <View className="flex-1">
            <Text className="text-xs text-gray-500">{positionTitle}</Text>
            <Text className="font-semibold text-gray-400">⛔ Abstained</Text>
            {perVoteLocation && (
              <LocationBlock location={perVoteLocation} compact />
            )}
          </View>
          <View className="bg-gray-100 rounded-full px-2 py-1">
            <Ionicons name="remove" size={14} color={COLORS.neutral[500]} />
          </View>
        </View>
      </View>
    );
  }

  const candidateName =
    vote.candidate_name ||
    `${vote.candidate?.user?.first_name || ""} ${vote.candidate?.user?.last_name || ""}`.trim() ||
    "Unknown Candidate";
  const partylistName =
    vote.partylist || vote.candidate?.partylist?.name || "Independent";

  return (
    <View
      className={`py-3 ${index !== total - 1 ? "border-b border-gray-100" : ""}`}
    >
      <View className="flex-row justify-between items-center">
        <View className="flex-1">
          <Text className="text-xs text-gray-500">{positionTitle}</Text>
          <Text className="font-semibold text-gray-800">{candidateName}</Text>
          {partylistName !== "Independent" && (
            <Text className="text-gray-400 text-xs">{partylistName}</Text>
          )}
          {perVoteLocation && (
            <LocationBlock location={perVoteLocation} compact />
          )}
        </View>
        <View className="bg-green-100 rounded-full px-2 py-1">
          <Ionicons name="checkmark" size={14} color={COLORS.success} />
        </View>
      </View>
    </View>
  );
};

// ============================================================
// Receipt Detail Modal
// ============================================================
const ReceiptDetailModal = ({
  visible,
  onClose,
  receipt,
  votes,
  isLoading,
}) => {
  const { theme } = useTheme();
  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";

  if (!receipt) return null;

  const headerLocation = receipt.location || null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      {/* SafeAreaProvider is required inside <Modal>: it renders in its own
          window, so insets from the parent screen don't reach it. */}
      <SafeAreaProvider>
        <View className="flex-1 bg-black/50 justify-end">
          {/* The white sheet IS the SafeAreaView, so it extends behind the
              Android nav buttons and the content ends above them. */}
          <SafeAreaView
            edges={["bottom"]}
            style={{
              backgroundColor: "#ffffff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              maxHeight: "85%",
            }}
          >
            {/* flexShrink keeps the ScrollView scrollable inside maxHeight */}
            <View className="p-6" style={{ flexShrink: 1 }}>
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-gray-800">
              Voting Receipt
            </Text>
            <TouchableOpacity onPress={onClose} className="p-1">
              <Ionicons name="close" size={24} color={COLORS.neutral[500]} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Receipt code + timestamp */}
            <View className="bg-primary-50 rounded-xl p-4 mb-3">
              <Text className="text-xs text-gray-500">Receipt Code</Text>
              <Text
                className="text-sm font-mono font-bold text-base"
                style={{ color: "black" }}
              >
                {receipt.receipt_code || "N/A"}
              </Text>
              <View className="flex-row items-center mt-2">
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={COLORS.neutral[400]}
                />
                <Text className="text-gray-500 text-xs ml-1">
                  {receipt.voted_at
                    ? new Date(receipt.voted_at).toLocaleString()
                    : "—"}
                </Text>
              </View>
            </View>

            {/* Location block (header) */}
            {!isLoading && (
              <LocationBlock location={headerLocation} showEmpty />
            )}

            {/* Election header */}
            <View className="mb-4">
              <Text className="text-lg font-bold text-gray-800">
                {receipt.election_title || "Election"}
              </Text>
              <Text className="text-gray-500 text-sm">
                {receipt.election_type || "General Election"}
              </Text>
            </View>

            {/* Votes list */}
            <View className="bg-gray-50 rounded-xl p-4 mb-4">
              <Text className="text-sm font-semibold text-gray-700 mb-2">
                Your Votes
              </Text>

              {isLoading ? (
                <View className="items-center justify-center py-8">
                  <ActivityIndicator size="small" color={getPrimaryColor()} />
                  <Text className="text-gray-500 text-sm mt-2">
                    Loading votes...
                  </Text>
                </View>
              ) : votes && votes.length > 0 ? (
                votes.map((vote, index) => (
                  <VoteRow
                    key={index}
                    vote={vote}
                    index={index}
                    total={votes.length}
                    headerLocation={headerLocation}
                  />
                ))
              ) : (
                <Text className="text-gray-400 text-sm text-center py-4">
                  No vote details available
                </Text>
              )}
            </View>

            <TouchableOpacity
              className="rounded-xl py-3 mb-4"
              style={{ backgroundColor: getPrimaryColor() }}
              onPress={onClose}
            >
              <Text
                className="text-white text-center font-semibold"
                style={{ color: theme.text?.primary || "#ffffff" }}
              >
                Close
              </Text>
            </TouchableOpacity>
          </ScrollView>
            </View>
          </SafeAreaView>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
};

// ============================================================
// Empty state
// ============================================================
const EmptyState = ({ message }) => (
  <View className="items-center justify-center py-20">
    <View className="w-24 h-24 rounded-full bg-gray-100 items-center justify-center mb-4">
      <Ionicons name="receipt-outline" size={48} color={COLORS.neutral[400]} />
    </View>
    <Text className="text-gray-600 font-medium text-center text-lg">
      No Voting History
    </Text>
    <Text className="text-gray-400 text-sm text-center mt-2 px-8">
      {message || "You haven't cast any votes yet. Go to Elections to vote!"}
    </Text>
  </View>
);

// ============================================================
// Main screen
// ============================================================
const VotingReceiptScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const getPrimaryColor = () =>
    theme.solid?.primary || theme.primary[800] || "#1a237e";
  const getPrimaryTextColor = () => theme.text?.primary || "#ffffff";
  const getSecondaryTextColor = () => theme.text?.secondary || "#ffc107";

  const {
    data: receipts = [],
    isLoading,
    refetch: refetchHistory,
    isFetching,
  } = useVoteHistory();

  const {
    data: receiptDetails,
    isLoading: isLoadingReceipt,
    refetch: refetchReceipt,
  } = useReceipt(selectedReceipt?.election_id, {
    enabled: !!selectedReceipt?.election_id && showDetailModal,
    staleTime: 10 * 60 * 1000,
  });

  // Merge the currently-selected election's details into the receipt
  // we render in the modal, since the modal needs both the header
  // (code, voted_at) and the votes list.
  const detailedReceipt = useMemo(() => {
    if (!selectedReceipt) return null;

    const fromDetails = receiptDetails || {};

    return {
      ...selectedReceipt,
      ...fromDetails,
      receipt_code:
        fromDetails.receipt_code ||
        selectedReceipt.receipt_code ||
        fromDetails?.receipt?.receipt_code ||
        null,
      voted_at:
        selectedReceipt.voted_at || fromDetails?.receipt?.generated_at || null,
      location: normalizeLocation(
        fromDetails?.receipt,
        fromDetails,
        fromDetails?.votes?.find?.((v) => normalizeLocation(v)),
        selectedReceipt,
      ),
      election_title:
        fromDetails?.election_title || selectedReceipt.election_title || null,
    };
  }, [selectedReceipt, receiptDetails]);

  const votesForModal = useMemo(() => {
    if (!receiptDetails) return [];
    return receiptDetails.votes || [];
  }, [receiptDetails]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetchHistory();
    if (selectedReceipt?.election_id) {
      queryClient.invalidateQueries({
        queryKey: voteKeys.receipt(selectedReceipt.election_id),
      });
    }
    setRefreshing(false);
  };

  const handleReceiptPress = (receipt) => {
    setSelectedReceipt(receipt);
    setShowDetailModal(true);
    // Defer refetch so useReceipt sees the election_id
    setTimeout(() => refetchReceipt(), 0);
  };

  const closeDetailModal = () => {
    setShowDetailModal(false);
    setSelectedReceipt(null);
  };

  return (
    <View className="flex-1 bg-gray-50">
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
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: getSecondaryTextColor() }}
              >
                Your Voting History
              </Text>
              <Text
                className="text-2xl font-bold tracking-tight"
                style={{ color: getPrimaryTextColor() }}
              >
                Voting Receipts
              </Text>
            </View>
          </View>
          <TouchableOpacity
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
            onPress={onRefresh}
            disabled={isFetching}
          >
            <Ionicons
              name="refresh-outline"
              size={20}
              color={getSecondaryTextColor()}
            />
          </TouchableOpacity>
        </View>
      </View>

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
        {isLoading ? (
          <View className="items-center justify-center py-16">
            <ActivityIndicator size="large" color={getPrimaryColor()} />
            <Text className="text-gray-500 text-sm mt-4">
              Loading receipts...
            </Text>
          </View>
        ) : receipts.length > 0 ? (
          <>
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-gray-500 text-sm">
                {receipts.length}{" "}
                {receipts.length === 1 ? "receipt" : "receipts"} found
              </Text>
              <View className="bg-gray-100 rounded-full px-2 py-0.5">
                <Text className="text-xs text-gray-600">
                  {receipts.length} valid
                </Text>
              </View>
            </View>
            {receipts.map((receipt, index) => (
              <ReceiptCard
                key={receipt.election_id || index}
                receipt={receipt}
                index={index}
                onPress={handleReceiptPress}
              />
            ))}
          </>
        ) : (
          <EmptyState message="You haven't cast any votes yet. Go to Elections to vote!" />
        )}
      </ScrollView>

      <ReceiptDetailModal
        visible={showDetailModal}
        onClose={closeDetailModal}
        receipt={detailedReceipt}
        votes={votesForModal}
        isLoading={isLoadingReceipt}
      />
    </View>
  );
};

export default VotingReceiptScreen;