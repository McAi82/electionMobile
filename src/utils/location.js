// src/utils/location.js
import * as Location from "expo-location";
import { Platform, Alert, Linking } from "react-native";

export async function getVoteLocation({
  timeoutMs = 8000,
  desiredAccuracy = Location.Accuracy.Balanced,
} = {}) {
  const timeoutPromise = new Promise((resolve) =>
    setTimeout(() => resolve(null), timeoutMs),
  );

  const workPromise = (async () => {
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        if (Platform.OS === "android") {
          Alert.alert(
            "Location Services Off",
            "Please enable location services in your device settings.",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Open Settings",
                onPress: () => Linking.openSettings().catch(() => {}),
              },
            ],
          );
        }
        return null;
      }

      let { status } = await Location.getForegroundPermissionsAsync();
      if (status !== "granted") {
        const req = await Location.requestForegroundPermissionsAsync();
        status = req.status;
      }
      if (status !== "granted") return null;

      const lastKnown = await Location.getLastKnownPositionAsync({
        maxAge: 5 * 60 * 1000,
        requiredAccuracy: 200,
      });

      const fresh = await Location.getCurrentPositionAsync({
        accuracy: desiredAccuracy,
      });

      const best = fresh || lastKnown;
      if (!best || !best.coords) return null;

      const { latitude, longitude, accuracy } = best.coords;
      if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !isFinite(latitude) ||
        !isFinite(longitude)
      ) {
        return null;
      }

      return {
        latitude,
        longitude,
        accuracy:
          typeof accuracy === "number" && accuracy >= 0 ? accuracy : null,
        source: "gps",
      };
    } catch (e) {
      console.warn("[getVoteLocation] failed:", e?.message || e);
      return null;
    }
  })();

  return Promise.race([workPromise, timeoutPromise]);
}