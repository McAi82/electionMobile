// src/api/axios.js
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ENV } from "../config/env";
import { getBaseUrl } from "../config/api";

const axiosInstance = axios.create({
  baseURL: getBaseUrl + "/api/",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: ENV.API_TIMEOUT || 30000,
});

// Request interceptor - Add token to every request
axiosInstance.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor - Handle 401 errors
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      console.log("401 Unauthorized - Clearing token");
      await AsyncStorage.removeItem("access_token");
      await AsyncStorage.removeItem("user");
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
