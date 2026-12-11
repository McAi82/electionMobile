// src/api/comments.js
import axios from "./axios";

export const commentAPI = {
  // ✅ Add /mobile prefix
  getByElection: (electionId) =>
    axios.get(`/mobile/comments/election/${electionId}`),
  create: (data) => axios.post("/mobile/comments", data),
  moderate: (commentId, isVisible) =>
    axios.put(`/mobile/comments/${commentId}/moderate`, {
      is_visible: isVisible,
    }),
  delete: (commentId) => axios.delete(`/mobile/comments/${commentId}`),
};
