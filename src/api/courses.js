// src/api/courses.js
import axios from "./axios";

export const courseAPI = {
  getAll: () => axios.get("/mobile/courses"),
  getById: (id) => axios.get(`/mobile/courses/${id}`),
};
