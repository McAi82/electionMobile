// src/api/helpers.js

/**
 * Safely extract data from API response
 * @param {Object} response - Axios response object
 * @param {string} key - Optional specific key to extract
 * @returns {Array|Object} - Extracted data
 */
export const extractData = (response, key = null) => {
  if (!response?.data) {
    console.warn("No response data");
    return key ? [] : {};
  }

  const data = response.data;

  // If key is provided, try to get that specific key
  if (key && data[key] !== undefined) {
    return data[key];
  }

  // Common mobile response patterns
  if (data.elections) return data.elections;
  if (data.candidates) return data.candidates;
  if (data.candidate) return data.candidate;
  if (data.election) return data.election;
  if (data.partylists) return data.partylists;
  if (data.partylist) return data.partylist;
  if (data.results) return data.results;
  if (data.ballot) return data.ballot;
  if (data.comments) return data.comments;
  if (data.votes) return data.votes;
  if (data.notifications) return data.notifications;
  if (data.data) return data.data;

  // If data is directly the array/object
  if (Array.isArray(data) || (typeof data === "object" && data !== null)) {
    return data;
  }

  return key ? [] : {};
};

/**
 * Extract array from response
 */
export const extractArray = (response) => {
  const data = extractData(response);
  return Array.isArray(data) ? data : [];
};

/**
 * Extract object from response
 */
export const extractObject = (response) => {
  const data = extractData(response);
  return typeof data === "object" && data !== null && !Array.isArray(data)
    ? data
    : {};
};
