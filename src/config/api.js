// src/config/api.js
export const url = "https://election.occph.com"; // Change to your local server IP

function _baseUrl() {
  return `${url}`;
}
// Give the function a `toString` that returns the string,
// so template literals and `+` concatenation produce the URL.
_baseUrl.toString = () => `${url}`;
export const getBaseUrl = _baseUrl;

export const API_BASE_URL = `${url}/api/`;
