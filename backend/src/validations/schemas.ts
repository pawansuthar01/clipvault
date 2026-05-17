/**
 * Input Validators - Zod schemas for request validation
 */

import { z } from 'zod';

const supportedDomains = [
  // YouTube
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  // Instagram
  'instagram.com',
  'www.instagram.com',
  // TikTok
  'tiktok.com',
  'www.tiktok.com',
  'vm.tiktok.com',    // TikTok short links
  'm.tiktok.com',
  // Twitter / X
  'twitter.com',
  'www.twitter.com',
  'mobile.twitter.com',
  'x.com',
  'www.x.com',
  // Facebook
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'fb.watch',         // Facebook short links
  'fb.com',
];

function isSupportedPublicMediaUrl(value: string): boolean {
  try {
    const parsed = new URL(value);

    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    if (parsed.username || parsed.password) return false;

    const hostname = parsed.hostname.toLowerCase();
    return supportedDomains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

// Media URL validation
export const mediaUrlSchema = z.object({
  url: z
    .string()
    .url('Invalid URL format')
    .refine(
      (url) => {
        return isSupportedPublicMediaUrl(url);
      },
      'URL must be from a supported platform (YouTube, Instagram, TikTok, Twitter, Facebook)'
    ),
});

// Download start validation
export const downloadStartSchema = z.object({
  mediaUrl: z
    .string()
    .url('Invalid media URL')
    .min(10, 'Media URL too short')
    .max(2048, 'Media URL too long')
    .refine(isSupportedPublicMediaUrl, 'Unsupported or unsafe media URL'),
  quality: z
    .string()
    .min(1, 'Quality is required')
    .max(20, 'Invalid quality format'),
  format: z
    .enum(['mp4', 'webm', 'mkv', 'mp3', 'm4a', 'aac', 'wav', 'flac'], {
      errorMap: () => ({ message: 'Invalid format' }),
    })
    .default('mp4'),
  audioOnly: z.boolean().default(false),
});

// Download status validation
export const downloadIdSchema = z.object({
  downloadId: z
    .string()
    .uuid('Invalid download ID format')
    .min(36, 'Invalid download ID'),
});

// Pagination validation
export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
});

export const adminNotificationSchema = z.object({
  title: z.string().trim().min(1, 'Notification title is required').max(80),
  message: z.string().trim().min(1, 'Notification message is required').max(500),
  imageUrl: z
    .string()
    .trim()
    .url('Invalid image URL')
    .max(2048)
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password;
      } catch {
        return false;
      }
    }, 'Invalid image URL')
    .optional(),
  imageData: z
    .string()
    .trim()
    .max(5_600_000, 'Image is too large')
    .refine((value) => /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i.test(value), 'Invalid image data')
    .optional(),
  userId: z.string().trim().min(1).max(160).optional(),
});

export const adminControlSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  notice: z.string().trim().max(300).optional(),
  maxConcurrentDownloads: z.number().int().min(1).max(10).optional(),
});

export const adminExtractorCookiesSchema = z.object({
  cookiesText: z
    .string()
    .min(20, 'Cookies file is empty')
    .max(2_000_000, 'Cookies file must be under 2 MB')
    .refine((value) => {
      const firstLine = value.trimStart().split(/\r?\n/, 1)[0].trim().toLowerCase();
      return firstLine === '# netscape http cookie file' || firstLine === '# http cookie file';
    }, 'Upload a Netscape cookies.txt file'),
});

// File size limits
export const MAX_DOWNLOAD_SIZE = 5 * 1024 * 1024 * 1024; // 5GB
export const MAX_CONCURRENT_DOWNLOADS_PER_USER = 3;

export type MediaUrlInput = z.infer<typeof mediaUrlSchema>;
export type DownloadStartInput = z.infer<typeof downloadStartSchema>;
export type DownloadIdInput = z.infer<typeof downloadIdSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type AdminNotificationInput = z.infer<typeof adminNotificationSchema>;
export type AdminControlInput = z.infer<typeof adminControlSchema>;
export type AdminExtractorCookiesInput = z.infer<typeof adminExtractorCookiesSchema>;

/**
 * Parse and validate input
 */
export function validateInput<T>(schema: z.ZodSchema<T>, data: any): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.errors[0]?.message}`);
    }
    throw error;
  }
}
