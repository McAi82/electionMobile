// src/ml/idFace.ts
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";
import type { ImageFaceDetector } from "react-native-vision-camera-face-detector";
import { preprocess, embedFace, FACE_EMBEDDING_CONFIG } from "./faceEmbedding";
import { assessCropQuality } from "./faceQuality";
import { faceRegion, alignFaceFromJpeg } from "./idImage";

const PHOTO_WIDTH = 1280;
const REGION_SIZE = 448;
const MIN_FACE_PX = 80;

const remove = (uri: string) =>
  FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});

export async function readIdPhoto(uri: string, detector: ImageFaceDetector) {
  // Re-saving applies the camera rotation, so detector and pixels agree.
  const photo = await manipulateAsync(uri, [{ resize: { width: PHOTO_WIDTH } }], {
    format: SaveFormat.JPEG,
    compress: 0.85,
    base64: true,
  });
  try {
    const faces = detector.detectFaces({ uri: photo.uri });
    if (faces.length === 0) {
      throw new Error("No face found on the ID. Retake it in good light, without glare.");
    }
    // IDs often have a second, faint copy of the photo: use the largest face.
    const face = faces.reduce((a, b) =>
      a.bounds.width * a.bounds.height > b.bounds.width * b.bounds.height ? a : b,
    );
    if (face.bounds.width < MIN_FACE_PX) {
      throw new Error("The ID is too far away. Move closer so it fills the frame.");
    }

    const region = faceRegion(face.bounds, photo.width, photo.height);
    const cut = await manipulateAsync(
      photo.uri,
      [
        { crop: { originX: region.originX, originY: region.originY, width: region.side, height: region.side } },
        { resize: { width: REGION_SIZE, height: REGION_SIZE } },
      ],
      { format: SaveFormat.JPEG, compress: 0.95, base64: true },
    );
    remove(cut.uri);

    const size = FACE_EMBEDDING_CONFIG.inputSize;
    const crop = alignFaceFromJpeg(cut.base64!, face, region, size);
    const quality = assessCropQuality(crop, size);
    const embedding = await embedFace(preprocess(crop));

    return {
      embedding: Array.from(embedding),
      image: photo.base64!,
      lowQuality: !quality.ok,
    };
  } finally {
    remove(photo.uri);
  }
}
