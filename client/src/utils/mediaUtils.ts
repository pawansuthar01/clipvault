/**
 * Media utility functions for URL parsing, validation, and metadata extraction
 */

export interface MediaMetadata {
  id: string;
  platform: 'youtube' | 'instagram' | 'tiktok' | 'twitter' | 'facebook' | 'generic';
  type: 'video' | 'audio' | 'shorts' | 'story' | 'reel';
  title: string;
  filename: string;
  url: string;
  duration?: number;
  thumbnail?: string;
}

export const mediaUtils = {
  /**
   * Extract platform from URL
   */
  getPlatformFromUrl: (url: string): 'youtube' | 'instagram' | 'tiktok' | 'twitter' | 'facebook' | 'generic' => {
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
    if (url.includes('instagram.com')) return 'instagram';
    if (url.includes('tiktok.com')) return 'tiktok';
    if (url.includes('twitter.com') || url.includes('x.com')) return 'twitter';
    if (url.includes('facebook.com') || url.includes('fb.watch') || url.includes('fb.com')) return 'facebook';
    return 'generic';
  },

  /**
   * Extract media ID from YouTube URL
   */
  extractYouTubeId: (url: string): string | null => {
    const patterns = [
      /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/(?:watch\?v=|embed\/|v\/)?([a-zA-Z0-9_-]{11})/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/(?:watch\?v=)?(?:.*&)?v=([a-zA-Z0-9_-]{11})/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  },

  /**
   * Extract media ID from Instagram URL
   */
  extractInstagramId: (url: string): string | null => {
    const patterns = [
      /instagram\.com\/p\/([a-zA-Z0-9_-]+)/,
      /instagram\.com\/reel\/([a-zA-Z0-9_-]+)/,
      /instagram\.com\/s\/([a-zA-Z0-9_-]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  },

  /**
   * Detect media type from URL or user selection
   */
  getMediaTypeFromUrl: (url: string): 'video' | 'audio' | 'shorts' | 'reel' | 'story' => {
    if (url.includes('youtube.com/shorts') || url.includes('youtu.be/shorts')) return 'shorts';
    if (url.includes('instagram.com/reel')) return 'reel';
    if (url.includes('instagram.com/s/')) return 'story';
    return 'video';
  },

  /**
   * Generate filename from media metadata
   */
  generateFilename: (metadata: Partial<MediaMetadata>, format: 'mp4' | 'mp3' | 'webm' = 'mp4'): string => {
    const id = metadata.id || 'download';
    const title = metadata.title ? metadata.title.replace(/[^a-zA-Z0-9-_]/g, '') : 'media';
    const timestamp = Date.now();

    return `${title}_${id}_${timestamp}.${format}`;
  },

  /**
   * Parse media URL to extract meaningful title/ID
   */
  extractMediaTitle: (url: string, mediaType: 'video' | 'audio' | 'shorts' | 'reel' | 'story' = 'video'): string => {
    const platform = mediaUtils.getPlatformFromUrl(url);

    let id = '';
    if (platform === 'youtube') {
      id = mediaUtils.extractYouTubeId(url) || '';
    } else if (platform === 'instagram') {
      id = mediaUtils.extractInstagramId(url) || '';
    }

    const typePrefix = mediaType === 'shorts' ? 'Shorts' : mediaType === 'reel' ? 'Reel' : 'Video';
    return `${typePrefix}_${id || 'Download'}`;
  },

  /**
   * Get file extension based on format and type
   */
  getFileExtension: (format: 'mp4' | 'mp3' | 'webm' | 'mkv' | 'wav' | 'aac' = 'mp4'): string => {
    return format;
  },

  /**
   * Convert media quality string to human readable
   */
  formatQuality: (quality: string): string => {
    const qualityMap: Record<string, string> = {
      '4k': '4K (2160p)',
      '1440p': '2K (1440p)',
      '1080p': 'Full HD (1080p)',
      '720p': 'HD (720p)',
      '480p': 'SD (480p)',
      '360p': 'Low (360p)',
      '240p': 'Very Low (240p)',
      '144p': 'Lowest (144p)',
      'mp3_320': 'MP3 320kbps',
      'mp3_192': 'MP3 192kbps',
      'mp3_128': 'MP3 128kbps',
      'aac': 'AAC',
      'wav': 'WAV',
      'best': 'Best Quality',
      'worst': 'Worst Quality',
    };

    return qualityMap[quality] || quality;
  },

  /**
   * Estimate download size based on duration and quality
   * Returns estimated size in MB
   */
  estimateDownloadSize: (durationSeconds: number, quality: string): number => {
    const qualityBitrates: Record<string, number> = {
      '4k': 50000, // 50 Mbps
      '1440p': 25000, // 25 Mbps
      '1080p': 10000, // 10 Mbps
      '720p': 5000, // 5 Mbps
      '480p': 2500, // 2.5 Mbps
      '360p': 1500, // 1.5 Mbps
      '240p': 800, // 800 kbps
      '144p': 400, // 400 kbps
      'mp3_320': 320, // 320 kbps
      'mp3_192': 192, // 192 kbps
      'mp3_128': 128, // 128 kbps
    };

    const bitrate = qualityBitrates[quality] || 5000;
    const bits = durationSeconds * bitrate * 1000;
    return Math.round(bits / (8 * 1024 * 1024)); // Convert bits to MB
  },

  /**
   * Estimate download time based on speed
   * Returns estimated time in seconds
   */
  estimateDownloadTime: (fileSizeMB: number, speedMbps: number = 5): number => {
    if (speedMbps <= 0) return Infinity;
    return (fileSizeMB * 8) / speedMbps;
  },

  /**
   * Validate media URL format (matches backend supported domains)
   */
  isValidMediaUrl: (url: string): boolean => {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.toLowerCase();

      const validDomains = [
        'youtube.com', 'youtu.be', 'music.youtube.com',
        'instagram.com',
        'tiktok.com', 'vm.tiktok.com', 'm.tiktok.com',
        'twitter.com', 'mobile.twitter.com', 'x.com',
        'facebook.com', 'm.facebook.com', 'fb.watch', 'fb.com',
      ];

      return validDomains.some(
        (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
      );
    } catch {
      return false;
    }
  },

  /**
   * Get safe filename by removing/replacing invalid characters
   */
  sanitizeFilename: (filename: string): string => {
    return filename
      .replace(/[<>:"/\\|?*]/g, '') // Remove invalid filesystem characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .substring(0, 255); // Limit to 255 characters
  },

  /**
   * Check if URL is a direct media link (mp4, mp3, etc.)
   */
  isDirectMediaLink: (url: string): boolean => {
    const mediaExtensions = ['.mp4', '.mp3', '.webm', '.mkv', '.wav', '.aac', '.flac'];
    const lowerUrl = url.toLowerCase();
    return mediaExtensions.some(ext => lowerUrl.includes(ext));
  },

  /**
   * Extract query parameters from URL
   */
  getUrlParams: (url: string): Record<string, string> => {
    try {
      const urlObj = new URL(url);
      const params: Record<string, string> = {};
      urlObj.searchParams.forEach((value, key) => {
        params[key] = value;
      });
      return params;
    } catch {
      return {};
    }
  },
};
