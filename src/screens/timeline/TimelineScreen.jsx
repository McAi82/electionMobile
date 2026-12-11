// src/screens/timeline/TimelineScreen.jsx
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
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Image,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Animated,
  PanResponder,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../contexts/AuthContext";
import { COLORS, SHADOWS } from "../../utils/theme";
import { FadeInUp } from "../../components/common/Animations";
import { campaignPostAPI } from "../../api/campaignPosts";
import { useElections } from "../../hooks/useElections";
import { getUserPhotoUrl } from "../../utils/photo";

// ============================================================
// ✅ Reaction Types (matches web Timeline)
// ============================================================
const REACTION_TYPES = {
  like: { label: "Like", emoji: "👍", color: "#3b82f6" },
  heart: { label: "Love", emoji: "❤️", color: "#ef4444" },
  laugh: { label: "Haha", emoji: "😂", color: "#f59e0b" },
  wow: { label: "Wow", emoji: "😮", color: "#8b5cf6" },
  sad: { label: "Sad", emoji: "😢", color: "#60a5fa" },
  angry: { label: "Angry", emoji: "😡", color: "#dc2626" },
};
const REACTION_ORDER = Object.keys(REACTION_TYPES);
const PICKER_ITEM_SIZE = 46;
const PICKER_PAD_X = 8;
const PICKER_PAD_Y = 6;
const PICKER_HIT_Y_OFFSET = 20;
const PICKER_ITEM_HEIGHT = 40;
const LONG_PRESS_MS = 320;

const safeHaptic = (fn) => {
  try {
    fn();
  } catch (e) {
    // expo-haptics not linked on this device/build — fail silently.
  }
};

const getPostTypeClasses = (type) => {
  switch (type) {
    case "survey":
      return { bg: "bg-purple-100", text: "text-purple-700" };
    case "announcement":
      return { bg: "bg-blue-100", text: "text-blue-700" };
    default:
      return { bg: "bg-green-100", text: "text-green-700" };
  }
};

const timeAgo = (dateStr) => {
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  return date.toLocaleDateString();
};

// ------------------------------------------------------------
// Reactor helpers — normalise whatever the API gives us
// ------------------------------------------------------------
const getReactorName = (reaction) => {
  if (reaction.user_name) return reaction.user_name;
  const u = reaction.user;
  if (u) {
    return `${u.first_name || ""} ${u.last_name || ""}`.trim() || "Unknown";
  }
  return "Unknown";
};

const getReactorPhoto = (reaction) => {
  const path = reaction.user_photo || reaction.user?.profile_photo;
  if (!path) return null;
  return getUserPhotoUrl({ profile_photo: path });
};

const getInitials = (name) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

// ============================================================
// ✅ Facebook-style Reaction Bar (long-press + drag to select)
// ============================================================
const ReactionBar = ({
  visible,
  position,
  hoveredKey,
  currentReaction,
  barScale,
}) => {
  if (!visible) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: position.left,
        top: position.top,
        zIndex: 50,
        elevation: 12,
        opacity: barScale,
        transform: [
          { scale: barScale },
          {
            translateY: barScale.interpolate({
              inputRange: [0, 1],
              outputRange: [12, 0],
            }),
          },
        ],
      }}
    >
      <View
        className="bg-white rounded-full flex-row px-2 py-1.5"
        style={SHADOWS.lg}
      >
        {REACTION_ORDER.map((key) => {
          const reaction = REACTION_TYPES[key];
          const isHovered = hoveredKey === key;
          const isActive = currentReaction === key;
          return (
            <View
              key={key}
              collapsable={false}
              className="items-center justify-center"
              style={{ width: PICKER_ITEM_SIZE }}
            >
              {isHovered && (
                <View
                  className="absolute rounded-md px-2.5 py-1"
                  style={{ top: -34, backgroundColor: "#111827" }}
                >
                  <Text className="text-white text-[11px] font-bold">
                    {reaction.label}
                  </Text>
                </View>
              )}
              <Text
                style={{
                  fontSize: isHovered ? 34 : isActive ? 28 : 26,
                  transform: [{ translateY: isHovered ? -14 : 0 }],
                }}
              >
                {reaction.emoji}
              </Text>
            </View>
          );
        })}
      </View>
    </Animated.View>
  );
};

// ============================================================
// ✅ Post Card
// ============================================================
const PostCard = ({ post, onReaction, onComment, currentUser }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [reactionPending, setReactionPending] = useState(false);
  const [summaryVisible, setSummaryVisible] = useState(false);

  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerPos, setPickerPos] = useState({ left: 0, top: 0 });
  const [hoveredKey, setHoveredKey] = useState(null);

  const cardRef = useRef(null);
  const cardWidthRef = useRef(0);
  const likeBtnRef = useRef(null);
  const pickerOrigin = useRef({ x: 0, y: 0 });
  const longPressTimer = useRef(null);
  const isLongPressRef = useRef(false);
  const hoveredKeyRef = useRef(null);

  const barScale = useRef(new Animated.Value(0)).current;
  const likeBounce = useRef(new Animated.Value(1)).current;
  const heartBurst = useRef(new Animated.Value(0)).current;
  const lastTapRef = useRef(0);

  const { theme } = useTheme();
  const primaryColor = theme.solid?.primary || theme.primary[800] || "#1a237e";
  const primaryText = theme.text?.primary || "#ffffff";

  const userReaction = post.user_reaction?.type || null;
  const reactionCounts = useMemo(() => {
    const counts = {};
    REACTION_ORDER.forEach((k) => (counts[k] = 0));
    (post.reactions || []).forEach((r) => {
      if (counts[r.type] !== undefined) counts[r.type] += 1;
    });
    return counts;
  }, [post.reactions]);

  const totalReactions = (post.reactions || []).length;
  const topReactions = Object.entries(reactionCounts)
    .filter(([_, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  // ✅ Group reactors by reaction type for the modal
  const reactorsByType = useMemo(() => {
    const grouped = {};
    REACTION_ORDER.forEach((k) => (grouped[k] = []));
    (post.reactions || []).forEach((r) => {
      if (grouped[r.type] === undefined) return;
      grouped[r.type].push({
        reaction_id: r.reaction_id,
        user_id: r.user_id,
        name: getReactorName(r),
        photo: getReactorPhoto(r),
      });
    });
    return grouped;
  }, [post.reactions]);

  // ✅ Candidate vs admin author resolution
  const isCandidatePost = !!post.candidate;

  const author = post.candidate?.user || {};
  const authorPhoto = isCandidatePost ? getUserPhotoUrl(author) : null;
  const authorName = isCandidatePost
    ? `${author.first_name || ""} ${author.last_name || ""}`.trim() ||
      "Candidate"
    : "OCC Election Admin";
  const authorInitials = isCandidatePost
    ? (author.first_name?.[0] || "") + (author.last_name?.[0] || "")
    : "";
  const typeClasses = getPostTypeClasses(post.type);

  // ---------------------------------------------------------
  // Reaction bar geometry
  // ---------------------------------------------------------
  const openPicker = () => {
    if (!likeBtnRef.current || !cardRef.current) return;
    cardRef.current.measureInWindow((cx, cy) => {
      likeBtnRef.current.measureInWindow((bx, by, bw) => {
        const approxWidth = REACTION_ORDER.length * PICKER_ITEM_SIZE + 16;
        let left = bx - cx + bw / 2 - approxWidth / 2;
        const maxLeft = Math.max(4, cardWidthRef.current - approxWidth - 4);
        left = Math.max(4, Math.min(left, maxLeft));
        const top = by - cy - 66;
        setPickerPos({ left, top });
        pickerOrigin.current = { x: cx + left, y: cy + top };
        setHoveredKey(null);
        hoveredKeyRef.current = null;
        setPickerVisible(true);
      });
    });
  };

  const closePicker = () => {
    Animated.timing(barScale, {
      toValue: 0,
      duration: 120,
      useNativeDriver: true,
    }).start(() => setPickerVisible(false));
  };

  useEffect(() => {
    if (pickerVisible) {
      Animated.spring(barScale, {
        toValue: 1,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }).start();
    }
  }, [pickerVisible]);

  const findReactionAt = (x, y) => {
    const origin = pickerOrigin.current;
    const relX = x - origin.x - PICKER_PAD_X;
    const relY = y - origin.y - PICKER_PAD_Y - PICKER_HIT_Y_OFFSET;
    if (relY < -46 || relY > PICKER_ITEM_HEIGHT + 12) return null;
    if (relX < -8) return null;
    const idx = Math.floor(relX / PICKER_ITEM_SIZE);
    if (idx < 0 || idx >= REACTION_ORDER.length) return null;
    return REACTION_ORDER[idx];
  };

  const bounceLikeButton = () => {
    likeBounce.setValue(0.8);
    Animated.spring(likeBounce, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const applyReaction = async (type) => {
    if (reactionPending) return;
    setReactionPending(true);
    bounceLikeButton();
    try {
      await onReaction(post.post_id, type);
    } finally {
      setReactionPending(false);
    }
  };

  const handleQuickTap = () => {
    applyReaction(userReaction ? null : "like");
  };

  const handleSelectReaction = (type) => {
    applyReaction(userReaction === type ? null : type);
  };

  // ---------------------------------------------------------
  // Long-press + drag gesture on the Like button
  // ---------------------------------------------------------
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        isLongPressRef.current = false;
        longPressTimer.current = setTimeout(() => {
          isLongPressRef.current = true;
          safeHaptic(() =>
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
          );
          openPicker();
        }, LONG_PRESS_MS);
      },
      onPanResponderMove: (_evt, gestureState) => {
        if (!isLongPressRef.current) return;
        const found = findReactionAt(gestureState.moveX, gestureState.moveY);
        if (found !== hoveredKeyRef.current) {
          hoveredKeyRef.current = found;
          setHoveredKey(found);
          if (found) safeHaptic(() => Haptics.selectionAsync());
        }
      },
      onPanResponderRelease: () => {
        clearTimeout(longPressTimer.current);
        if (isLongPressRef.current) {
          const chosen = hoveredKeyRef.current;
          closePicker();
          if (chosen) handleSelectReaction(chosen);
        } else {
          handleQuickTap();
        }
        isLongPressRef.current = false;
        hoveredKeyRef.current = null;
      },
      onPanResponderTerminate: () => {
        clearTimeout(longPressTimer.current);
        closePicker();
        isLongPressRef.current = false;
        hoveredKeyRef.current = null;
      },
    }),
  ).current;

  // ---------------------------------------------------------
  // Double-tap on the post body to love it
  // ---------------------------------------------------------
  const handleContentPress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
      if (!userReaction) applyReaction("heart");
      heartBurst.setValue(0);
      Animated.sequence([
        Animated.spring(heartBurst, {
          toValue: 1,
          friction: 3,
          useNativeDriver: true,
        }),
        Animated.timing(heartBurst, {
          toValue: 0,
          duration: 250,
          delay: 350,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      lastTapRef.current = now;
    }
  };

  const handleSubmitComment = async () => {
    const text = commentText.trim();
    if (!text || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onComment(post.post_id, text);
      setCommentText("");
    } finally {
      setSubmittingComment(false);
    }
  };

  const currentUserInitials =
    (currentUser?.first_name?.[0] || "") + (currentUser?.last_name?.[0] || "");
  const currentUserPhoto = getUserPhotoUrl(currentUser || {});

  // ---------------------------------------------------------
  // Render a single reactor row
  // ---------------------------------------------------------
  const renderReactorRow = (person) => (
    <View
      key={person.user_id}
      className="flex-row items-center py-2 border-b border-gray-100"
    >
      {person.photo ? (
        <Image
          source={{ uri: person.photo }}
          className="w-10 h-10 rounded-full"
          style={{ backgroundColor: "#e5e7eb" }}
        />
      ) : (
        <View
          className="w-10 h-10 rounded-full items-center justify-center"
          style={{ backgroundColor: primaryColor }}
        >
          <Text className="text-xs font-bold" style={{ color: primaryText }}>
            {getInitials(person.name)}
          </Text>
        </View>
      )}
      <Text
        className="ml-3 flex-1 font-semibold text-gray-800"
        numberOfLines={1}
      >
        {person.name}
      </Text>
    </View>
  );

  return (
    <FadeInUp>
      <View
        ref={cardRef}
        className="mb-3"
        style={{ position: "relative" }}
        onLayout={(e) => {
          cardWidthRef.current = e.nativeEvent.layout.width;
        }}
      >
        <View
          className="bg-white rounded-2xl overflow-hidden"
          style={SHADOWS.md}
        >
          {/* Post Header */}
          <View className="p-3.5 pb-2">
            <View className="flex-row items-center">
              {isCandidatePost ? (
                <>
                  <View
                    className="w-11 h-11 rounded-full items-center justify-center overflow-hidden"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {authorPhoto ? (
                      <Image
                        source={{ uri: authorPhoto }}
                        className="w-full h-full"
                      />
                    ) : (
                      <Text
                        className="font-bold text-sm"
                        style={{ color: primaryText }}
                      >
                        {authorInitials.toUpperCase() || "C"}
                      </Text>
                    )}
                  </View>
                  <View className="flex-1 ml-2.5">
                    <Text className="font-bold text-gray-900" numberOfLines={1}>
                      {authorName}
                    </Text>
                    <View className="flex-row items-center mt-0.5 flex-wrap">
                      <Text className="text-gray-500 text-xs">
                        {post.candidate?.position?.title || "Candidate"}
                      </Text>
                      {post.candidate?.partylist?.name && (
                        <>
                          <Text className="text-gray-400 text-xs"> • </Text>
                          <Text className="text-gray-500 text-xs">
                            {post.candidate.partylist.name}
                          </Text>
                        </>
                      )}
                      <Text className="text-gray-400 text-xs"> • </Text>
                      <Text className="text-gray-400 text-xs">
                        {timeAgo(post.created_at)}
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <View
                    className="w-11 h-11 rounded-full items-center justify-center"
                    style={{ backgroundColor: "#1f2937" }}
                  >
                    <Ionicons name="sparkles" size={18} color="#ffffff" />
                  </View>
                  <View className="flex-1 ml-2.5">
                    <Text className="font-bold text-gray-900" numberOfLines={1}>
                      OCC Election Admin
                    </Text>
                    <View className="flex-row items-center mt-0.5 flex-wrap">
                      <Text className="text-gray-500 text-xs">
                        Official Announcement
                      </Text>
                      <Text className="text-gray-400 text-xs"> • </Text>
                      <Text className="text-gray-400 text-xs">
                        {timeAgo(post.created_at)}
                      </Text>
                    </View>
                  </View>
                </>
              )}
              <View className={`${typeClasses.bg} px-2 py-0.5 rounded-full`}>
                <Text className={`${typeClasses.text} text-[10px] font-bold`}>
                  {post.type?.toUpperCase()}
                </Text>
              </View>
            </View>

            <TouchableOpacity activeOpacity={0.9} onPress={handleContentPress}>
              {post.title && (
                <Text className="font-extrabold text-base text-gray-900 mt-2">
                  {post.title}
                </Text>
              )}
              <Text className="text-gray-700 text-sm mt-1 leading-5">
                {post.content}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Stats Row — tappable to open reactor list */}
          <TouchableOpacity
            activeOpacity={totalReactions > 0 ? 0.6 : 1}
            disabled={totalReactions === 0}
            onPress={() => setSummaryVisible(true)}
            className="px-3.5 py-2 border-t border-gray-100 flex-row justify-between items-center"
          >
            <View className="flex-row items-center">
              {totalReactions > 0 ? (
                <>
                  <View className="flex-row">
                    {topReactions.map(([type]) => (
                      <Text key={type} className="text-sm -ml-1">
                        {REACTION_TYPES[type].emoji}
                      </Text>
                    ))}
                  </View>
                  <Text className="text-gray-500 text-xs ml-1">
                    {totalReactions}
                  </Text>
                </>
              ) : (
                <Text className="text-gray-400 text-xs">
                  Be the first to react
                </Text>
              )}
            </View>
            <TouchableOpacity
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => setShowComments((v) => !v)}
            >
              <Text className="text-gray-500 text-xs">
                {post.comments_count || 0} comments
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>

          {/* Action Buttons */}
          <View className="flex-row border-t border-gray-100">
            <Animated.View
              {...panResponder.panHandlers}
              ref={likeBtnRef}
              collapsable={false}
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: 10,
                transform: [{ scale: likeBounce }],
              }}
              accessibilityRole="button"
              accessibilityLabel={
                userReaction
                  ? `Reacted ${REACTION_TYPES[userReaction].label}. Tap to remove, hold to change.`
                  : "Like this post. Hold to choose a reaction."
              }
            >
              {reactionPending ? (
                <ActivityIndicator size="small" color={COLORS.neutral[400]} />
              ) : userReaction ? (
                <>
                  <Text className="text-base">
                    {REACTION_TYPES[userReaction].emoji}
                  </Text>
                  <Text
                    className="ml-1.5 font-bold text-[13px]"
                    style={{ color: REACTION_TYPES[userReaction].color }}
                  >
                    {REACTION_TYPES[userReaction].label}
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name="thumbs-up-outline"
                    size={18}
                    color={COLORS.neutral[500]}
                  />
                  <Text className="ml-1.5 text-gray-500 font-semibold text-[13px]">
                    Like
                  </Text>
                </>
              )}
            </Animated.View>

            <TouchableOpacity
              onPress={() => setShowComments((v) => !v)}
              className="flex-1 flex-row items-center justify-center py-2.5"
              accessibilityRole="button"
              accessibilityLabel="Show comments"
            >
              <Ionicons
                name="chatbubble-outline"
                size={18}
                color={COLORS.neutral[500]}
              />
              <Text className="ml-1.5 text-gray-500 font-semibold text-[13px]">
                Comment
              </Text>
            </TouchableOpacity>
          </View>

          {/* Comments Section */}
          {showComments && (
            <View className="px-3.5 pb-3 pt-2 border-t border-gray-100">
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center overflow-hidden mr-2">
                  {currentUserPhoto ? (
                    <Image
                      source={{ uri: currentUserPhoto }}
                      className="w-full h-full"
                    />
                  ) : (
                    <Text className="text-[11px] font-bold text-gray-600">
                      {currentUserInitials.toUpperCase() || "U"}
                    </Text>
                  )}
                </View>
                <TextInput
                  value={commentText}
                  onChangeText={setCommentText}
                  placeholder="Write a comment..."
                  placeholderTextColor={COLORS.neutral[400]}
                  className="flex-1 bg-gray-100 rounded-full px-3.5 py-2 text-sm text-gray-900"
                  returnKeyType="send"
                  maxLength={500}
                  onSubmitEditing={handleSubmitComment}
                  editable={!submittingComment}
                />
                <TouchableOpacity
                  onPress={handleSubmitComment}
                  disabled={!commentText.trim() || submittingComment}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  className={`ml-2 w-9 h-9 rounded-full items-center justify-center ${
                    commentText.trim() ? "" : "bg-gray-300"
                  }`}
                  style={
                    commentText.trim()
                      ? { backgroundColor: primaryColor }
                      : undefined
                  }
                >
                  {submittingComment ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Ionicons name="send" size={16} color="#fff" />
                  )}
                </TouchableOpacity>
              </View>

              {(post.comments || []).slice(0, 5).map((c) => (
                <View
                  key={c.comment_id}
                  className="flex-row mt-2.5 items-start"
                >
                  <View className="w-7 h-7 rounded-full bg-gray-200 items-center justify-center">
                    <Text className="text-[11px] font-bold text-gray-600">
                      {(c.user?.first_name?.[0] || "") +
                        (c.user?.last_name?.[0] || "")}
                    </Text>
                  </View>
                  <View className="flex-1 ml-2">
                    <View className="bg-gray-100 rounded-2xl px-2.5 py-1.5">
                      <Text className="text-xs font-bold text-gray-900">
                        {c.user?.first_name} {c.user?.last_name}
                      </Text>
                      <Text className="text-[13px] text-gray-700">
                        {c.content}
                      </Text>
                    </View>
                    <Text className="text-[10px] text-gray-400 mt-1 ml-1">
                      {timeAgo(c.created_at)}
                    </Text>
                  </View>
                </View>
              ))}

              {(post.comments_count || 0) > 5 && (
                <Text
                  className="text-xs font-semibold mt-2"
                  style={{ color: primaryColor }}
                >
                  View all {post.comments_count} comments
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Double-tap heart burst */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: "30%",
            left: "50%",
            marginLeft: -34,
            opacity: heartBurst,
            transform: [
              {
                scale: heartBurst.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.4, 1.3],
                }),
              },
            ],
          }}
        >
          <Ionicons name="heart" size={68} color="#ef4444" />
        </Animated.View>

        {/* Facebook-style Reaction Bar */}
        <ReactionBar
          visible={pickerVisible}
          position={pickerPos}
          hoveredKey={hoveredKey}
          currentReaction={userReaction}
          barScale={barScale}
        />

        {/* ============================================================ */}
        {/* Reaction Summary Modal — grouped by type, with the reactor list */}
        {/* ============================================================ */}
        <Modal
          visible={summaryVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setSummaryVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setSummaryVisible(false)}
            className="flex-1 bg-black/40 justify-end"
          >
            <TouchableOpacity
              activeOpacity={1}
              className="bg-white rounded-t-3xl p-5"
              style={{ maxHeight: "75%" }}
            >
              {/* Modal header */}
              <View className="flex-row justify-between items-center mb-3">
                <Text className="text-lg font-extrabold text-gray-900">
                  Reactions ({totalReactions})
                </Text>
                <TouchableOpacity onPress={() => setSummaryVisible(false)}>
                  <Ionicons
                    name="close"
                    size={22}
                    color={COLORS.neutral[500]}
                  />
                </TouchableOpacity>
              </View>

              {totalReactions === 0 ? (
                <Text className="text-center text-gray-500 py-6">
                  No reactions yet.
                </Text>
              ) : (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 24 }}
                >
                  {REACTION_ORDER.filter((k) => reactionCounts[k] > 0).map(
                    (k) => (
                      <View key={k} className="mb-4">
                        {/* Reaction type header */}
                        <View className="flex-row items-center mb-2 pb-1 border-b border-gray-100">
                          <Text className="text-2xl mr-2">
                            {REACTION_TYPES[k].emoji}
                          </Text>
                          <Text className="font-bold text-sm text-gray-800">
                            {REACTION_TYPES[k].label}
                          </Text>
                          <View className="ml-auto bg-gray-100 rounded-full px-2 py-0.5">
                            <Text className="text-xs font-semibold text-gray-600">
                              {reactionCounts[k]}
                            </Text>
                          </View>
                        </View>

                        {/* Reactor list for this reaction type */}
                        <View>{reactorsByType[k].map(renderReactorRow)}</View>
                      </View>
                    ),
                  )}
                </ScrollView>
              )}
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </View>
    </FadeInUp>
  );
};

// ============================================================
// ✅ Skeleton loader for the initial feed load
// ============================================================
const SkeletonCard = () => (
  <View className="bg-white rounded-2xl mb-3 p-3.5" style={SHADOWS.md}>
    <View className="flex-row items-center">
      <View className="w-11 h-11 rounded-full bg-gray-200" />
      <View className="ml-2.5 flex-1">
        <View className="h-3 w-32 bg-gray-200 rounded-full" />
        <View className="h-2.5 w-20 bg-gray-100 rounded-full mt-2" />
      </View>
    </View>
    <View className="h-3 w-full bg-gray-100 rounded-full mt-4" />
    <View className="h-3 w-4/5 bg-gray-100 rounded-full mt-2" />
    <View className="h-9 w-full bg-gray-50 rounded-xl mt-4" />
  </View>
);

// ============================================================
// ✅ Main Timeline Screen
// ============================================================
const TimelineScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { theme } = useTheme();

  const primaryColor = theme.solid?.primary || theme.primary[800] || "#1a237e";
  const primaryText = theme.text?.primary || "#ffffff";
  const secondaryText = theme.text?.secondary || "#ffc107";

  const [selectedElection, setSelectedElection] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showElectionModal, setShowElectionModal] = useState(false);

  const { data: elections = [], isLoading: electionsLoading } = useElections();

  useEffect(() => {
    if (elections.length > 0 && !selectedElection) {
      setSelectedElection(elections[0]);
    }
  }, [elections]);

  useEffect(() => {
    if (selectedElection) fetchPosts();
  }, [selectedElection]);

  const fetchPosts = async () => {
    if (!selectedElection) return;
    setLoading(true);
    try {
      const response = await campaignPostAPI.getPosts(
        selectedElection.election_id,
        1,
      );
      const data = response.data;

      let postsData = [];
      if (data?.data?.data) postsData = data.data.data;
      else if (Array.isArray(data?.data)) postsData = data.data;
      else if (Array.isArray(data)) postsData = data;

      setPosts(postsData);
    } catch (err) {
      console.error("Failed to fetch posts:", err);
      Alert.alert(
        "Couldn't load timeline",
        "Please check your connection and try again.",
      );
      setPosts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPosts();
  };

  const handleReaction = useCallback(
    async (postId, type) => {
      let previousSnapshot = null;
      setPosts((prev) => {
        previousSnapshot = prev;
        return prev.map((p) => {
          if (p.post_id !== postId) return p;
          if (!type) {
            return {
              ...p,
              reactions: (p.reactions || []).filter(
                (r) => r.user_id !== user?.user_id,
              ),
              user_reaction: undefined,
            };
          }
          const optimisticReaction = {
            type,
            user_id: user?.user_id,
            user: {
              user_id: user?.user_id,
              first_name: user?.first_name,
              last_name: user?.last_name,
              profile_photo: user?.profile_photo,
            },
            user_name:
              `${user?.first_name || ""} ${user?.last_name || ""}`.trim(),
            user_photo: user?.profile_photo,
          };
          const filtered = (p.reactions || []).filter(
            (r) => r.user_id !== user?.user_id,
          );
          return {
            ...p,
            reactions: [...filtered, optimisticReaction],
            user_reaction: optimisticReaction,
          };
        });
      });

      try {
        if (!type) {
          await campaignPostAPI.removeReaction(postId);
          return;
        }
        const response = await campaignPostAPI.addReaction(postId, type);
        const reaction = response.data?.data || response.data;
        setPosts((prev) =>
          prev.map((p) => {
            if (p.post_id !== postId) return p;
            const filtered = (p.reactions || []).filter(
              (r) => r.user_id !== reaction.user_id,
            );
            return {
              ...p,
              reactions: [...filtered, reaction],
              user_reaction: reaction,
            };
          }),
        );
      } catch (err) {
        console.error("Reaction failed:", err);
        if (previousSnapshot) setPosts(previousSnapshot);
        Alert.alert("Error", "Couldn't save your reaction. Please try again.");
      }
    },
    [user?.user_id],
  );

  const handleComment = useCallback(async (postId, content) => {
    try {
      const response = await campaignPostAPI.addComment(postId, content);
      const newComment = response.data?.data || response.data;
      setPosts((prev) =>
        prev.map((p) =>
          p.post_id === postId
            ? {
                ...p,
                comments: [newComment, ...(p.comments || [])],
                comments_count: (p.comments_count || 0) + 1,
              }
            : p,
        ),
      );
    } catch (err) {
      console.error("Comment failed:", err);
      Alert.alert("Error", "Failed to post comment");
      throw err;
    }
  }, []);

  const renderPost = useCallback(
    ({ item }) => (
      <PostCard
        post={item}
        onReaction={handleReaction}
        onComment={handleComment}
        currentUser={user}
      />
    ),
    [handleReaction, handleComment, user],
  );

  if (electionsLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color={primaryColor} />
        <Text className="text-gray-500 mt-3">Loading timeline...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-gray-50"
    >
      {/* Header */}
      <View
        className="pt-5 pb-4 px-4"
        style={{ backgroundColor: primaryColor }}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <Text
              className="text-[11px] font-bold tracking-widest"
              style={{ color: secondaryText }}
            >
              CAMPAIGN FEED
            </Text>
            <Text
              className="text-2xl font-extrabold mt-0.5"
              style={{ color: primaryText }}
            >
              Timeline
            </Text>
          </View>
          <TouchableOpacity
            onPress={onRefresh}
            disabled={refreshing}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Refresh timeline"
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={secondaryText} />
            ) : (
              <Ionicons
                name="refresh-outline"
                size={20}
                color={secondaryText}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* Election selector chip */}
        <TouchableOpacity
          onPress={() => setShowElectionModal(true)}
          className="mt-3.5 bg-white/15 rounded-xl px-3.5 py-2.5 flex-row items-center justify-between border border-white/20"
        >
          <View className="flex-row items-center flex-1">
            <Ionicons name="calendar-outline" size={16} color={secondaryText} />
            <Text
              className="ml-2 font-semibold text-sm"
              style={{ color: primaryText }}
              numberOfLines={1}
            >
              {selectedElection?.title || "Select Election"}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={18} color={secondaryText} />
        </TouchableOpacity>
      </View>

      {/* Feed */}
      {loading && posts.length === 0 ? (
        <View style={{ padding: 12 }}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => String(item.post_id)}
          renderItem={renderPost}
          contentContainerStyle={{
            padding: 12,
            paddingBottom: 32,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          removeClippedSubviews={false}
          ListEmptyComponent={
            <View className="items-center py-16">
              <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center">
                <Ionicons
                  name="chatbubbles-outline"
                  size={40}
                  color={COLORS.neutral[400]}
                />
              </View>
              <Text className="text-gray-600 font-semibold mt-4 text-base">
                No posts yet
              </Text>
              <Text className="text-gray-400 mt-1 text-center px-6">
                Candidate posts will appear here once they start campaigning.
              </Text>
            </View>
          }
        />
      )}

      {/* Election Selector Modal */}
      <Modal
        visible={showElectionModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowElectionModal(false)}
      >
        {/* SafeAreaProvider is required inside <Modal>: it renders in its own
            window, so insets from the parent screen don't reach it. */}
        <SafeAreaProvider>
          <View className="flex-1 bg-black/50 justify-end">
            {/* The white sheet IS the SafeAreaView, so it extends behind the
                Android nav buttons and the list ends above them. */}
            <SafeAreaView
              edges={["bottom"]}
              style={{
                backgroundColor: "#ffffff",
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                maxHeight: "70%",
              }}
            >
              {/* flexShrink keeps the FlatList scrollable inside maxHeight */}
              <View className="p-5" style={{ flexShrink: 1 }}>
                <View className="flex-row justify-between items-center mb-4">
                  <Text className="text-lg font-extrabold text-gray-900">
                    Select Election
                  </Text>
                  <TouchableOpacity onPress={() => setShowElectionModal(false)}>
                    <Ionicons
                      name="close"
                      size={24}
                      color={COLORS.neutral[500]}
                    />
                  </TouchableOpacity>
                </View>

                <FlatList
                  data={elections}
                  keyExtractor={(item) => item.election_id.toString()}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => {
                    const isActive =
                      selectedElection?.election_id === item.election_id;
                    return (
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedElection(item);
                          setShowElectionModal(false);
                        }}
                        className={`p-3.5 rounded-xl mb-2 ${
                          isActive ? "" : "bg-gray-100"
                        }`}
                        style={
                          isActive
                            ? { backgroundColor: primaryColor }
                            : undefined
                        }
                      >
                        <Text
                          className={`font-bold ${
                            isActive ? "" : "text-gray-900"
                          }`}
                          style={isActive ? { color: primaryText } : undefined}
                        >
                          {item.title}
                        </Text>
                        <Text
                          className={`text-xs mt-0.5 ${
                            isActive ? "text-white/80" : "text-gray-500"
                          }`}
                        >
                          {item.election_type} •{" "}
                          {new Date(item.voting_start).toLocaleDateString()}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
            </SafeAreaView>
          </View>
        </SafeAreaProvider>
      </Modal>
    </KeyboardAvoidingView>
  );
};

export default TimelineScreen;
