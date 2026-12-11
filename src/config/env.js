// src/config/env.js
import Constants from "expo-constants";
import { url } from "./api";

const expoConfig = Constants.expoConfig || {};

export const ENV = {
  // API
  API_URL: `${url}/api/`,

  // App
  APP_ENV: expoConfig.extra?.APP_ENV || process.env.APP_ENV || "development",
  APP_DEBUG:
    expoConfig.extra?.APP_DEBUG === "true" ||
    process.env.APP_DEBUG === "true" ||
    true,

  // Security
  SESSION_TIMEOUT: parseInt("15"),
  ENABLE_BIOMETRIC:
    expoConfig.extra?.ENABLE_BIOMETRIC !== "false" &&
    process.env.ENABLE_BIOMETRIC !== "false",

  // Network
  API_TIMEOUT: parseInt(
    expoConfig.extra?.API_TIMEOUT || process.env.API_TIMEOUT || "30000",
  ),

  // Feature Flags
  ENABLE_CANDIDATE_COMPARISON:
    expoConfig.extra?.ENABLE_CANDIDATE_COMPARISON !== "false",
  ENABLE_LIVE_RESULTS: expoConfig.extra?.ENABLE_LIVE_RESULTS !== "false",
  ENABLE_FEEDBACK: expoConfig.extra?.ENABLE_FEEDBACK !== "false",
  ENABLE_NOTIFICATIONS: expoConfig.extra?.ENABLE_NOTIFICATIONS !== "false",

  // Logging
  ENABLE_LOGGING: expoConfig.extra?.ENABLE_LOGGING !== "false",
  LOG_LEVEL: expoConfig.extra?.LOG_LEVEL || process.env.LOG_LEVEL || "debug",

  // Dev
  ALLOW_SELF_SIGNED_CERTS:
    expoConfig.extra?.ALLOW_SELF_SIGNED_CERTS === "true" ||
    process.env.ALLOW_SELF_SIGNED_CERTS === "true" ||
    true,
  DISABLE_SSL_VERIFICATION:
    expoConfig.extra?.DISABLE_SSL_VERIFICATION === "true" ||
    process.env.DISABLE_SSL_VERIFICATION === "true" ||
    true,
};

export default ENV;