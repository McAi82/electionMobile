// src/components/common/ThemeSelector.jsx
import React from "react";
import { View, Text, TouchableOpacity, Modal, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../contexts/ThemeContext";
import { COLORS } from "../../utils/theme";

const ThemeSelector = ({ visible, onClose }) => {
  const { theme, changeTheme, getAvailableThemes } = useTheme();
  const availableThemes = getAvailableThemes();

  const getThemeColor = (themeId) => {
    switch (themeId) {
      case "blue":
        return "#1a237e";
      case "gold":
        return "#F5CC11";
      case "maroon":
        return "#880e4f";
      default:
        return "#1a237e";
    }
  };

  const getThemeBg = (themeId) => {
    switch (themeId) {
      case "blue":
        return "#e8eaf6";
      case "gold":
        return "#FCF2C1";
      case "maroon":
        return "#fce4ec";
      default:
        return "#e8eaf6";
    }
  };

  const getThemePreviewColors = (themeId) => {
    switch (themeId) {
      case "blue":
        return ["#1a237e", "#283593", "#3949ab"];
      case "gold":
        return ["#F5CC11", "#F8DA53", "#B7940A"];
      case "maroon":
        return ["#880e4f", "#ad1457", "#c2185b"];
      default:
        return ["#1a237e", "#283593", "#3949ab"];
    }
  };

  const getThemeSecondaryColor = (themeId) => {
    switch (themeId) {
      case "blue":
        return "#ffc107";
      case "gold":
        return "#1a237e";
      case "maroon":
        return "#ffc107";
      default:
        return "#ffc107";
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Choose Theme</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <View style={styles.themeList}>
            {availableThemes.map((t) => {
              const isActive = theme.id === t.id;
              const color = getThemeColor(t.id);
              const bgColor = getThemeBg(t.id);
              const previewColors = getThemePreviewColors(t.id);
              const secondaryColor = getThemeSecondaryColor(t.id);

              return (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.themeItem,
                    isActive && styles.themeItemActive,
                    { borderColor: isActive ? color : "#e5e7eb" },
                  ]}
                  onPress={() => {
                    changeTheme(t.id);
                    setTimeout(onClose, 300);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.themePreview}>
                    <View
                      style={[styles.colorCircle, { backgroundColor: color }]}
                    />
                    <View style={styles.colorStrip}>
                      <View
                        style={[
                          styles.strip,
                          { backgroundColor: previewColors[0] },
                        ]}
                      />
                      <View
                        style={[
                          styles.strip,
                          { backgroundColor: previewColors[1] },
                        ]}
                      />
                      <View
                        style={[
                          styles.strip,
                          { backgroundColor: previewColors[2] },
                        ]}
                      />
                    </View>
                    <View
                      style={[
                        styles.secondaryCircle,
                        { backgroundColor: secondaryColor },
                      ]}
                    />
                  </View>
                  <View style={styles.themeInfo}>
                    <Text
                      style={[
                        styles.themeName,
                        isActive && styles.themeNameActive,
                        { color: isActive ? color : "#333" },
                      ]}
                    >
                      {t.name}
                    </Text>
                    {isActive && (
                      <View style={styles.activeBadge}>
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={color}
                        />
                        <Text style={[styles.activeText, { color }]}>
                          Active
                        </Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  container: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "80%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1a1a2e",
  },
  closeBtn: {
    padding: 4,
  },
  themeList: {
    gap: 12,
  },
  themeItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    backgroundColor: "#fff",
  },
  themeItemActive: {
    backgroundColor: "rgba(245, 204, 17, 0.10)",
  },
  themePreview: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },
  colorCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
  },
  secondaryCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: 4,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  colorStrip: {
    flexDirection: "column",
    gap: 3,
    marginRight: 8,
  },
  strip: {
    width: 20,
    height: 5,
    borderRadius: 2.5,
  },
  themeInfo: {
    flex: 1,
  },
  themeName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  themeNameActive: {
    fontWeight: "700",
  },
  activeBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  activeText: {
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  closeButton: {
    backgroundColor: "#f3f4f6",
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
    alignItems: "center",
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#4b5563",
  },
});

export default ThemeSelector;