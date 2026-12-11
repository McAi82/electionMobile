// src/screens/auth/IdVerificationScreen.jsx
import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useImageFaceDetector } from "react-native-vision-camera-face-detector";
import { useAuth } from "../../contexts/AuthContext";
import { readIdPhoto } from "../../ml/idFace";
import { submitIdVerification, getFaceAuthHeaders } from "../../api/faceApi";

const DETECTOR_OPTIONS = { performanceMode: "accurate", runLandmarks: true, minFaceSize: 0.05 };

export default function IdVerificationScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { login } = useAuth();
  // Set by FaceRegistrationScreen when the user isn't signed in yet.
  const signInAfter = !!route.params?.signInAfter;
  const detector = useImageFaceDetector(DETECTOR_OPTIONS);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Take a clear photo of the front of your school ID.");
  const [done, setDone] = useState(false);

  // Leave this screen. If we came straight from registration (not signed in
  // yet), sign the user in now, whether they verified or skipped.
  const finish = async () => {
    if (!signInAfter) return navigation.goBack();
    setBusy(true);
    try {
      const email = await AsyncStorage.getItem("login_email");
      const password = await AsyncStorage.getItem("login_password");
      if (email && password) {
        const res = await login(email, password);
        if (res?.success) return;
      }
    } finally {
      setBusy(false);
    }
    navigation.replace("Login");
  };

  const capture = async () => {
    let uri;
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setMessage("Camera permission is needed to photograph your ID.");
        return;
      }
      const shot = await ImagePicker.launchCameraAsync({ quality: 0.9 });
      if (shot.canceled) return;
      uri = shot.assets[0].uri;

      setBusy(true);
      setMessage("Checking your ID…");
      const result = await readIdPhoto(uri, detector);
      const headers = await getFaceAuthHeaders(
        await AsyncStorage.getItem("login_email"),
        await AsyncStorage.getItem("login_password"),
      );
      const { data } = await submitIdVerification(
        { id_encoding: result.embedding, id_image: result.image, low_quality: result.lowQuality },
        headers,
      );
      setDone(true);
      setMessage(
        data.status === "approved"
          ? "Your ID is verified."
          : "Your ID was submitted. An administrator will review it.",
      );
    } catch (e) {
      setMessage(e.message || "Something went wrong. Please try again.");
    } finally {
      if (uri) FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>ID Verification</Text>
      <Text style={styles.body}>{message}</Text>
      {busy ? (
        <ActivityIndicator size="large" color="#3b82f6" />
      ) : (
        <Pressable style={styles.button} onPress={done ? finish : capture}>
          <Text style={styles.buttonText}>{done ? "Done" : "Take ID Photo"}</Text>
        </Pressable>
      )}
      {!busy && !done && (
        <Pressable onPress={finish}>
          <Text style={styles.link}>{signInAfter ? "Skip for now" : "Go Back"}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0b1120", alignItems: "center", justifyContent: "center", padding: 24, gap: 18 },
  title: { color: "#fff", fontSize: 22, fontWeight: "700" },
  body: { color: "rgba(255,255,255,0.7)", textAlign: "center", lineHeight: 20 },
  button: { backgroundColor: "#3b82f6", paddingHorizontal: 28, paddingVertical: 14, borderRadius: 14 },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  link: { color: "rgba(255,255,255,0.6)", fontWeight: "600" },
});