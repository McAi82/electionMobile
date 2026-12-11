// src/api/elections.js
import axios from "./axios";

export const electionAPI = {
  getAll: () => axios.get("/mobile/elections"),
  getActive: () => axios.get("/mobile/elections/active"),
  getById: (id) => axios.get(`/mobile/elections/${id}`),
  getLiveResults: (id) => axios.get(`/mobile/elections/${id}/live-results`),
  getResults: (id) => axios.get(`/mobile/elections/${id}/results`),
  getAllWithResults: () => axios.get("/mobile/elections?with_results=true"),
};