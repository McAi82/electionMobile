// src/utils/photo.js
import { getBaseUrl } from "../config/api";

/**
 * Resolve a user's profile picture URL.
 * Only the uploaded profile_photo is used — face captures are ignored.
 */
export const getUserPhotoUrl = (user, cacheBust = "") => {
  if (!user) return null;

  const path = user.profile_photo;
  if (!path) return null;

  if (path.startsWith("http")) {
    return cacheBust ? `${path}?t=${cacheBust}` : path;
  }

  const clean = path.startsWith("/") ? path : `/${path}`;
  const suffix = cacheBust ? `?t=${cacheBust}` : "";
  return `${getBaseUrl()}${clean}${suffix}`;
};