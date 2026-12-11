// src/api/campaign.js
import axios from "./axios";

export const campaignScheduleAPI = {
  // Get schedules for a specific candidate
  getByCandidate: (candidateId) =>
    axios.get(`/mobile/campaign-schedules/candidate/${candidateId}`),
};