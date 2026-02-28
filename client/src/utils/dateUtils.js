/**
 * @file Date formatting helper utilities.
 */

/**
 * Formats a date-like value for UI display using locale-sensitive options.
 *
 * @param {string | number | Date | null | undefined} date - Date-like input.
 * @param {string} [locale="en-US"] - BCP-47 locale string.
 * @param {Intl.DateTimeFormatOptions} [options] - Intl formatting options.
 * @returns {string} Formatted date string or empty string when date is absent.
 * @throws {RangeError} Throws when date value is invalid for `Date` construction.
 */
export const formatDateForDisplay = (
  date,
  locale = "en-US",
  options = { year: "numeric", month: "short", day: "2-digit" }
) => {
  if (!date) {
    return "";
  }

  return new Intl.DateTimeFormat(locale, options).format(new Date(date));
};

/**
 * Formats date/time using timezone-aware Intl.DateTimeFormat.
 *
 * @param {string | number | Date | null | undefined} date - Date-like input.
 * @param {{
 *   locale?: string;
 *   timezone?: string;
 *   options?: Intl.DateTimeFormatOptions;
 * }} [config={}] - Formatter configuration.
 * @returns {string} Formatted date/time string or empty string when date is absent.
 * @throws {RangeError} Throws when date value is invalid.
 */
export const formatDateTimeForDisplay = (date, config = {}) => {
  if (!date) {
    return "";
  }

  const locale = config.locale || "en-US";
  const timezone = config.timezone || "UTC";
  const options = config.options || {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  };

  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: timezone,
  }).format(new Date(date));
};

const getPartValue = (parts, type) => {
  return parts.find((part) => part.type === type)?.value || "";
};

const resolveDateParts = (date, locale, timezone) => {
  const parts = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: timezone,
  }).formatToParts(new Date(date));

  return {
    year: getPartValue(parts, "year"),
    month: getPartValue(parts, "month"),
    day: getPartValue(parts, "day"),
  };
};

const resolveTimeParts = (date, locale, timezone, hour12) => {
  const parts = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12,
    timeZone: timezone,
  }).formatToParts(new Date(date));

  return {
    hour: getPartValue(parts, "hour"),
    minute: getPartValue(parts, "minute"),
    dayPeriod: getPartValue(parts, "dayPeriod"),
  };
};

/**
 * Formats a date according to user appearance preferences (MDY/DMY/YMD).
 *
 * @param {string | number | Date | null | undefined} date - Date-like input.
 * @param {{
 *   locale?: string;
 *   timezone?: string;
 *   dateFormat?: "MDY" | "DMY" | "YMD";
 * }} [config={}] - Formatting preferences.
 * @returns {string} Formatted date or empty string when date is absent.
 * @throws {RangeError} Throws when date value is invalid.
 */
export const formatDateForPreferences = (date, config = {}) => {
  if (!date) {
    return "";
  }

  const locale = config.locale || "en-US";
  const timezone = config.timezone || "UTC";
  const dateFormat = config.dateFormat || "MDY";

  const { year, month, day } = resolveDateParts(date, locale, timezone);

  if (dateFormat === "DMY") {
    return `${day}/${month}/${year}`;
  }

  if (dateFormat === "YMD") {
    return `${year}-${month}-${day}`;
  }

  return `${month}/${day}/${year}`;
};

/**
 * Formats a date/time according to user appearance preferences.
 *
 * @param {string | number | Date | null | undefined} date - Date-like input.
 * @param {{
 *   locale?: string;
 *   timezone?: string;
 *   dateFormat?: "MDY" | "DMY" | "YMD";
 *   timeFormat?: "12H" | "24H";
 * }} [config={}] - Formatting preferences.
 * @returns {string} Formatted date/time or empty string when date is absent.
 * @throws {RangeError} Throws when date value is invalid.
 */
export const formatDateTimeForPreferences = (date, config = {}) => {
  if (!date) {
    return "";
  }

  const locale = config.locale || "en-US";
  const timezone = config.timezone || "UTC";
  const dateFormat = config.dateFormat || "MDY";
  const timeFormat = config.timeFormat || "12H";

  const dateLabel = formatDateForPreferences(date, {
    locale,
    timezone,
    dateFormat,
  });

  const hour12 = timeFormat !== "24H";
  const { hour, minute, dayPeriod } = resolveTimeParts(
    date,
    locale,
    timezone,
    hour12,
  );

  const timeLabel = hour12 && dayPeriod ? `${hour}:${minute} ${dayPeriod}` : `${hour}:${minute}`;

  return `${dateLabel} ${timeLabel}`.trim();
};

export default formatDateForDisplay;
