// src/api/faceApi.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getBaseUrl } from "../config/api";

async function post(path, body, headers = {}) {
  const base = typeof getBaseUrl === "function" ? await getBaseUrl() : getBaseUrl;
  const res = await fetch(`${base}/api/mobile${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.response = { status: res.status, data };
    throw err;
  }
  return { status: res.status, data };
}

/** Logged-in users use their token; new users get a short-lived face token. */
export async function getFaceAuthHeaders(email, password) {
  const token = await AsyncStorage.getItem("access_token");
  if (token) return { Authorization: `Bearer ${token}` };
  if (!email || !password) {
    throw new Error("Please sign in again before registering your face.");
  }
  const { data } = await post("/face/token", { email, password });
  return { "X-Face-Token": data.face_token };
}

export const checkFaceDuplicate = (payload, headers) =>
  post("/face/check-duplicate", payload, headers);

export const uploadFaceRegistration = (payload, headers) =>
  post("/face/register", payload, headers);

export const submitIdVerification = (payload, headers) =>
  post("/face/id-verification", payload, headers);

export async function getDeviceId() {
  let id = await AsyncStorage.getItem("device_id");
  if (!id) {
    id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    await AsyncStorage.setItem("device_id", id);
  }
  return id;
}
