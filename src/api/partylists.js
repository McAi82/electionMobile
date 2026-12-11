// src/api/partylists.js
import axios from "./axios";

export const partylistAPI = {
  getAll: (electionId) =>
    axios.get(
      `/mobile/partylists${electionId ? `?election_id=${electionId}` : ""}`,
    ),
  getById: (id) => axios.get(`/mobile/partylists/${id}`),
  getByElection: (electionId) =>
    axios.get(`/mobile/partylists?election_id=${electionId}`),
};
