/**
 * Utility function for handling multilingual error messages from API responses
 */

/**
 * Extracts the appropriate language version from a multilingual message object
 * @param message - Can be a string or an object with language keys like { "en": "English error", "fr": "French error" }
 * @param currentLocale - The current locale (e.g., 'en', 'fr')
 * @returns The localized message string
 */
export function getLocalizedMessage(
  message: string | Record<string, string> | undefined | null,
  currentLocale: string = "fr"
): string {
  // Handle null/undefined cases
  if (!message) {
    return "";
  }

  // If it's already a string, return as-is
  if (typeof message === "string") {
    return message;
  }

  // If it's an object with language keys
  if (typeof message === "object" && message !== null) {
    // Try current locale first
    if (message[currentLocale]) {
      return message[currentLocale];
    }

    // Try French as fallback
    if (message["fr"]) {
      return message["fr"];
    }

    // Try English as secondary fallback
    if (message["en"]) {
      return message["en"];
    }

    // Get any available language
    const availableKeys = Object.keys(message);
    if (availableKeys.length > 0) {
      return message[availableKeys[0]];
    }
  }

  // Final fallback
  return "An error occurred";
}

/**
 * Gets the current locale from the URL path
 */
export function getCurrentLocale(): string {
  if (typeof window === "undefined") {
    return "fr"; // Server-side default
  }

  // Get from URL path
  const pathname = window.location.pathname;
  const segments = pathname.split("/");
  const urlLocale = segments[1];

  if (urlLocale === "fr" || urlLocale === "en") {
    return urlLocale;
  }

  // Default fallback
  return "fr";
}
