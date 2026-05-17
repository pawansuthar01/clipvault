import { existsSync } from 'fs';
import path from 'path';

const DEFAULT_ACCEPT_LANGUAGE = 'en-US,en;q=0.9';

function defaultCookiePath(): string {
  return path.resolve(process.cwd(), 'runtime', 'cookies.txt');
}

function rawErrorText(error: unknown): string {
  const typed = error as { stderr?: string; stdout?: string; message?: string } | null;
  return [typed?.stderr, typed?.stdout, typed?.message, error instanceof Error ? error.message : String(error)]
    .filter(Boolean)
    .join('\n');
}

export function getYtDlpRuntimeArgs(): string[] {
  const args: string[] = [
    '--js-runtimes',
    process.env.YT_DLP_JS_RUNTIME || 'node:/usr/bin/node',
  ];
  const extractorArgs = process.env.YT_DLP_EXTRACTOR_ARGS?.trim();
  const cookiesPath = getExistingYtDlpCookiePath();
  const cookiesFromBrowser = process.env.YT_DLP_COOKIES_FROM_BROWSER?.trim();
  const userAgent = process.env.YT_DLP_USER_AGENT?.trim();

  if (extractorArgs) {
    args.push('--extractor-args', extractorArgs);
  }

  if (cookiesPath) {
    args.push('--cookies', cookiesPath);
  } else if (cookiesFromBrowser) {
    args.push('--cookies-from-browser', cookiesFromBrowser);
  }

  if (userAgent) {
    args.push('--user-agent', userAgent);
  }

  args.push('--add-header', `Accept-Language:${process.env.YT_DLP_ACCEPT_LANGUAGE || DEFAULT_ACCEPT_LANGUAGE}`);

  return args;
}

export function getConfiguredYtDlpCookiePath(): string {
  return (process.env.YT_DLP_COOKIES_PATH || process.env.YOUTUBE_COOKIES_PATH || defaultCookiePath()).trim();
}

export function getExistingYtDlpCookiePath(): string | null {
  const configuredPath = getConfiguredYtDlpCookiePath();
  return configuredPath && existsSync(configuredPath) ? configuredPath : null;
}

export function hasYtDlpCookies(): boolean {
  return Boolean(getExistingYtDlpCookiePath());
}

function inferExtractor(normalized: string): 'youtube' | 'instagram' | 'tiktok' | 'twitter' | 'facebook' | 'unknown' {
  if (normalized.includes('[youtube]') || normalized.includes('youtube.com') || normalized.includes('youtu.be')) {
    return 'youtube';
  }
  if (normalized.includes('[instagram]') || normalized.includes('instagram.com')) return 'instagram';
  if (normalized.includes('[tiktok]') || normalized.includes('tiktok.com')) return 'tiktok';
  if (normalized.includes('[twitter]') || normalized.includes('[x]') || normalized.includes('twitter.com') || normalized.includes('x.com')) {
    return 'twitter';
  }
  if (normalized.includes('[facebook]') || normalized.includes('facebook.com')) return 'facebook';
  return 'unknown';
}

export function getYtDlpPublicError(error: unknown, url?: string): string {
  const text = rawErrorText(error);
  const normalized = `${text}\n${url || ''}`.toLowerCase();
  const extractor = inferExtractor(normalized);

  // Authentication / cookie errors
  if (
    normalized.includes('sign in to confirm') ||
    normalized.includes('not a bot') ||
    normalized.includes('cookies for the authentication') ||
    normalized.includes('login required') ||
    normalized.includes('login page') ||
    normalized.includes('rate-limit reached') ||
    normalized.includes('please log in') ||
    normalized.includes('access required')
  ) {
    if (extractor === 'youtube') {
      return 'YouTube requires authenticated extractor cookies for this video. Admin must refresh cookies and try again.';
    }
    if (extractor === 'instagram') {
      return 'Instagram requires login cookies, or this content is private/rate-limited. Admin must refresh extractor cookies and try again.';
    }
    if (extractor === 'tiktok') {
      return 'TikTok requires login cookies or has rate-limited the server. Admin must refresh extractor cookies and try again.';
    }
    if (extractor === 'twitter') {
      return 'Twitter/X requires login cookies for this content. Admin must refresh extractor cookies and try again.';
    }
    if (extractor === 'facebook') {
      return 'Facebook requires login cookies for this content. Admin must refresh extractor cookies and try again.';
    }
    return 'This platform requires login cookies or has rate-limited the server. Admin must refresh extractor cookies and try again.';
  }

  // Content unavailable / removed / private
  if (
    normalized.includes('video unavailable') ||
    normalized.includes('private video') ||
    normalized.includes('has been removed') ||
    normalized.includes('copyright claim') ||
    normalized.includes('this post is not available') ||
    normalized.includes('content is not available') ||
    normalized.includes('account has been suspended')
  ) {
    return 'This media is unavailable, private, deleted, or blocked by the platform.';
  }

  // Unsupported URL
  if (normalized.includes('unsupported url') || normalized.includes('not a valid url')) {
    return 'This link is not supported. Please paste a valid public media URL from YouTube, Instagram, TikTok, or Twitter.';
  }

  // JavaScript runtime missing (server config issue)
  if (normalized.includes('no supported javascript runtime')) {
    return 'The server media extractor is missing a JavaScript runtime. Please contact the admin.';
  }

  // Timeout
  if (normalized.includes('timed out') || normalized.includes('socket-timeout')) {
    return 'The media service timed out while reading this link. Please retry.';
  }

  // yt-dlp returned no URL (silent failure)
  if (normalized.includes('returned no url') || normalized.includes('returned no direct url')) {
    return 'Could not extract a direct download URL. The content may be restricted or in an unsupported format. Please try again.';
  }

  return 'Could not load media. Please check the link and try again.';
}
