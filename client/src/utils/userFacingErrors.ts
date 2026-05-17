/**
 * Converts raw backend/network errors into clean user-facing messages.
 * Filters out technical jargon, server paths, and yt-dlp internals.
 */
export function toUserFacingError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : fallback;

  const text = String(raw || fallback).trim();
  const normalized = text.toLowerCase();

  // Cookies / authentication required
  if (
    normalized.includes('requires authenticated extractor cookies') ||
    normalized.includes('requires login cookies') ||
    normalized.includes('refresh extractor cookies') ||
    normalized.includes('rate-limited the server') ||
    normalized.includes('extractor cookies and try again')
  ) {
    return text.length <= 200 ? text : 'This platform needs fresh extractor cookies. Contact the admin.';
  }

  // Raw yt-dlp arguments leaked into error messages
  if (
    normalized.includes('/yt-dlp') ||
    normalized.includes('--dump-json') ||
    normalized.includes('--socket-timeout') ||
    normalized.includes('cookies for the authentication') ||
    normalized.includes('sign in to confirm') ||
    normalized.includes('not a bot')
  ) {
    return 'This platform needs fresh extractor cookies. Contact the admin.';
  }

  // Video unavailable / private / removed
  if (
    normalized.includes('video unavailable') ||
    normalized.includes('private video') ||
    normalized.includes('has been removed') ||
    normalized.includes('copyright claim') ||
    normalized.includes('blocked by youtube') ||
    normalized.includes('unavailable, private, deleted')
  ) {
    return 'This media is unavailable, private, or has been removed.';
  }

  // CDN URL expired (direct-to-device flow)
  if (
    normalized.includes('download link expired') ||
    normalized.includes('url expired') ||
    normalized.includes('http 403') ||
    normalized.includes('http 410') ||
    normalized.includes('403 forbidden')
  ) {
    return 'Download link expired. Please paste the URL again to start a fresh download.';
  }

  // Network errors
  if (
    normalized.includes('network request failed') ||
    normalized.includes('failed to fetch') ||
    normalized.includes('econnrefused') ||
    normalized.includes('etimedout') ||
    normalized.includes('no internet')
  ) {
    return 'Network connection failed. Please check your internet and try again.';
  }

  // Download timed out
  if (
    normalized.includes('timed out') ||
    normalized.includes('socket-timeout') ||
    normalized.includes('timeout')
  ) {
    return 'The request timed out. Please try again.';
  }

  // Unsupported URL / platform
  if (
    normalized.includes('unsupported url') ||
    normalized.includes('not a valid url') ||
    normalized.includes('unsupported platform')
  ) {
    return 'This link is not supported. Please paste a valid YouTube, Instagram, TikTok, or Twitter URL.';
  }

  // Suppress very long raw server errors
  if (text.length > 200) {
    return fallback;
  }

  return text || fallback;
}
