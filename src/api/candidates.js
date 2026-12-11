// src/api/candidates.js
import axios from "./axios";

export const candidateAPI = {
  // ✅ Add /mobile prefix
  getByElection: (electionId) =>
    axios.get(`/mobile/candidates/election/${electionId}`),
  getById: (id) => axios.get(`/mobile/candidates/${id}`),
  getBallot: (electionId) =>
    axios.get(`/mobile/elections/${electionId}/ballot`),
};
