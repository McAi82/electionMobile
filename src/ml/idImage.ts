// src/ml/idImage.ts
// Pure pixel work for a still ID photo (no native modules).
import { decode as decodeJpeg } from "jpeg-js";
import { base64ToUint8 } from "./base64";
import {
  cropFaceToUint8,
  extractEyePoints,
  FACE_CROP_CONFIG,
} from "./faceAlignment";

export interface Box { x: number; y: number; width: number; height: number }

/** Square window around a face, kept inside the picture. */
export function faceRegion(box: Box, imageW: number, imageH: number) {
  const side = Math.floor(
    Math.min(Math.max(box.width, box.height) * 2, imageW, imageH),
  );
  const clamp = (v: number, max: number) => Math.floor(Math.min(max, Math.max(0, v)));
  return {
    originX: clamp(box.x + box.width / 2 - side / 2, imageW - side),
    originY: clamp(box.y + box.height / 2 - side / 2, imageH - side),
    side,
  };
}

/**
 * Turn the JPEG of that window into the 112x112 aligned face, using the same
 * crop function as the live camera.
 */
export function alignFaceFromJpeg(
  jpegBase64: string,
  face: { bounds: Box; landmarks?: any; yawAngle?: number },
  region: { originX: number; originY: number; side: number },
  outSize: number,
): Uint8Array {
  const img = decodeJpeg(base64ToUint8(jpegBase64), {
    useTArray: true,
    formatAsRGBA: false,
  });
  const { width, height } = img;
  const k = width / region.side;
  const map = (p: { x: number; y: number }) => ({
    x: (p.x - region.originX) * k,
    y: (p.y - region.originY) * k,
  });
  const bounds = {
    ...map(face.bounds),
    width: face.bounds.width * k,
    height: face.bounds.height * k,
  };
  const landmarks: Record<string, { x: number; y: number }> = {};
  for (const key of ["LEFT_EYE", "RIGHT_EYE"]) {
    const p = face.landmarks?.[key];
    if (p) landmarks[key] = map(p);
  }

  // cropFaceToUint8 expects the camera resizer's row order.
  let pixels: Uint8Array = img.data;
  if (FACE_CROP_CONFIG.bufferBottomUp) {
    const stride = width * 3;
    const flipped = new Uint8Array(pixels.length);
    for (let y = 0; y < height; y++) {
      flipped.set(pixels.subarray(y * stride, (y + 1) * stride), (height - 1 - y) * stride);
    }
    pixels = flipped;
  }

  return cropFaceToUint8(
    pixels, width, height, width, height, bounds,
    extractEyePoints({ bounds, landmarks }, face.yawAngle ?? 0),
    outSize,
  );
}
