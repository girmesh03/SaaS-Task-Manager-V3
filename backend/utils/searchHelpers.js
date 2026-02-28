/**
 * @file Search helper utilities.
 */

/**
 * Escapes a string so it can be safely embedded inside a RegExp constructor.
 *
 * @param {string} value - Raw user input.
 * @returns {string} Escaped regex-safe string.
 * @throws {never} This helper does not throw.
 */
export const escapeRegExp = (value) => {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Builds a case-insensitive regex for a user query.
 *
 * @param {string} query - Raw query string.
 * @returns {RegExp} Case-insensitive regex.
 * @throws {never} This helper does not throw.
 */
export const buildSearchRegex = (query) => {
  return new RegExp(escapeRegExp(String(query || "").trim()), "i");
};

export default {
  escapeRegExp,
  buildSearchRegex,
};

