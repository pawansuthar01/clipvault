const DEFAULT_BACKEND_ORIGIN = 'http://localhost:5000';

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function originFromApiUrl(apiUrl: string): string {
  try {
    const parsed = new URL(apiUrl);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return DEFAULT_BACKEND_ORIGIN;
  }
}

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL;
const configuredSocketUrl = process.env.EXPO_PUBLIC_SOCKET_URL;

export const API_BASE_URL = stripTrailingSlash(
  configuredApiUrl || `${DEFAULT_BACKEND_ORIGIN}/api`
);

export const SOCKET_BASE_URL = stripTrailingSlash(
  configuredSocketUrl || originFromApiUrl(API_BASE_URL)
);

export const API_TIMEOUT_MS = Number(process.env.EXPO_PUBLIC_API_TIMEOUT || 30000);
