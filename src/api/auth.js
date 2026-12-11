// src/api/auth.js
import axios from "./axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const authAPI = {
  login: (email, password) => axios.post("/mobile/login", { email, password }),
  register: (data) => axios.post("/mobile/register", data),
  logout: () => axios.post("/mobile/logout"),
  getMe: () => axios.get("/mobile/me"),

  verifyCredentials: (data) => axios.post("/mobile/verify-credentials", data),

  changePassword: (data) => axios.post("/mobile/change-password", data),
  forgotPassword: (data) => axios.post("/mobile/forgot-password", data),
  resetPassword: (data) => axios.post("/mobile/reset-password", data),

  // ✅ Profile photo
  uploadProfilePhoto: (formData) =>
    axios.post("/mobile/profile/photo", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  deleteProfilePhoto: () => axios.delete("/mobile/profile/photo"),
};