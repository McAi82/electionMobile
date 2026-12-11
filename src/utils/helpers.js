// src/utils/courseHelper.js

/**
 * Get course display string from user object
 * @param {Object} user - User object from API
 * @returns {string} - Formatted course display
 */
export const getCourseDisplay = (user) => {
  if (!user) return "N/A";

  // New structure: user.course is an object
  if (user.course && typeof user.course === "object") {
    return user.course.course_code || user.course.course_name || "N/A";
  }

  // Old structure fallback (string)
  if (typeof user.course === "string") {
    return user.course;
  }

  return "N/A";
};

/**
 * Get section display from user object
 * @param {Object} user - User object from API
 * @returns {string} - Formatted section display
 */
export const getSectionDisplay = (user) => {
  if (!user?.section) return "";
  return `Section ${user.section.section_code}`;
};

/**
 * Get full course and section display
 * @param {Object} user - User object from API
 * @returns {string} - Formatted course and section
 */
export const getCourseSectionDisplay = (user) => {
  const course = getCourseDisplay(user);
  const section = getSectionDisplay(user);
  if (course === "N/A") return "No course assigned";
  return section ? `${course} - ${section}` : course;
};
