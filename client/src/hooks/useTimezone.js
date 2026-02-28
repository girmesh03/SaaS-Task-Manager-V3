/**
 * @file Timezone hook utility.
 */
import { useMemo } from "react";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../redux/features";
import {
  formatDateForPreferences,
  formatDateTimeForPreferences,
} from "../utils/dateUtils";
import { DEFAULT_USER_PREFERENCES } from "../utils/constants";

/**
 * Resolves the active timezone context and Intl-based date formatters.
 *
 * @returns {{
 *   timezone: string;
 *   locale: string;
 *   formatDate: (date: string | number | Date | null | undefined) => string;
 *   formatDateTime: (date: string | number | Date | null | undefined) => string;
 * }} Timezone + formatting helpers.
 * @throws {never} This hook does not throw.
 */
export const useTimezone = () => {
  const user = useSelector(selectCurrentUser);
  const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const fallbackLocale =
    typeof navigator !== "undefined" ? navigator.language || "en-US" : "en-US";

  const appearance = user?.preferences?.appearance || {};
  const userTimezone =
    appearance.timezone || DEFAULT_USER_PREFERENCES.appearance.timezone || browserTimezone;
  const locale =
    appearance.language || DEFAULT_USER_PREFERENCES.appearance.language || fallbackLocale;
  const dateFormat =
    appearance.dateFormat || DEFAULT_USER_PREFERENCES.appearance.dateFormat || "MDY";
  const timeFormat =
    appearance.timeFormat || DEFAULT_USER_PREFERENCES.appearance.timeFormat || "12H";

  const formatDate = useMemo(() => {
    return (date) =>
      formatDateForPreferences(date, {
        locale,
        timezone: userTimezone,
        dateFormat,
      });
  }, [dateFormat, locale, userTimezone]);

  const formatDateTime = useMemo(() => {
    return (date) =>
      formatDateTimeForPreferences(date, {
        locale,
        timezone: userTimezone,
        dateFormat,
        timeFormat,
      });
  }, [dateFormat, locale, timeFormat, userTimezone]);

  return {
    timezone: userTimezone,
    locale,
    formatDate,
    formatDateTime,
  };
};

export default useTimezone;
