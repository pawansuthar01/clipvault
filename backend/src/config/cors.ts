const DEFAULT_ORIGINS = ['http://localhost:3000', 'http://localhost:5000'];

export function getAllowedOrigins(): string[] {
  const configured = [
    process.env.FRONTEND_URL,
    process.env.APP_PUBLIC_URL,
    process.env.PUBLIC_BASE_URL,
    process.env.BACKEND_PUBLIC_URL,
  ]
    .filter(Boolean)
    .flatMap((value) => String(value).split(','))
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_ORIGINS, ...configured]));
}

export function isOriginAllowed(origin?: string): boolean {
  if (!origin) {
    return true;
  }

  return getAllowedOrigins().includes(origin.replace(/\/+$/, ''));
}

export function corsOriginCallback(
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean) => void
) {
  if (isOriginAllowed(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error(`Origin not allowed by CORS: ${origin}`));
}
