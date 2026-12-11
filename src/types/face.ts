// src/types/face.ts
export type FacePose = "front" | "left" | "right";

export interface RegisteredFace {
  id: string;
  name: string;
  embedding: Float32Array;
  createdAt: number;
}

export interface MatchResult {
  face: RegisteredFace;
  similarity: number;
}
