// src/api/votes.js
import axios from "./axios";

export const voteAPI = {
  castVote: (electionId, votes, otpToken, location = null) =>
    axios.post(
      `/mobile/elections/${electionId}/vote`,
      {
        votes,
        ...(location ? { location } : {}),
      },
      {
        headers: otpToken ? { "X-Vote-Otp-Token": otpToken } : {},
      },
    ),

  requestVoteOtp: (electionId) =>
    axios.post(`/mobile/elections/${electionId}/vote/request-otp`),

  verifyVoteOtp: (electionId, code) =>
    axios.post(`/mobile/elections/${electionId}/vote/verify-otp`, { code }),

  checkStatus: (electionId) =>
    axios.get(`/mobile/elections/${electionId}/vote-status`),

  getHistory: () => axios.get("/mobile/votes/history"),

  getReceipt: (electionId) =>
    axios.get(`/mobile/elections/${electionId}/receipt`),

  resendReceipt: (electionId) =>
    axios.post(`/mobile/elections/${electionId}/resend-receipt`),

  getStatistics: (electionId) =>
    axios.get(`/mobile/elections/${electionId}/statistics`),

  getTicketsForCandidate: (electionId, candidateId) =>
    axios.get(
      `web/elections/${electionId}/candidates/${candidateId}/tickets`,
    ),
};