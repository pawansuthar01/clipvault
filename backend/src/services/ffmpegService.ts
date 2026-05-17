/**
 * FFmpeg Service - Video conversion and processing
 */

import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import { logger } from '@/utils/logger';
import { getEnv } from '@/config/env';

const execFileAsync = promisify(execFile);

export interface ConversionOptions {
  inputPath: string;
  outputPath: string;
  format: string;
  quality?: 'low' | 'medium' | 'high';
  audioOnly?: boolean;
  videoCodec?: string;
  audioCodec?: string;
  onProgress?: (progress: number) => void;
}

class FFmpegService {
  private ffmpegPath: string;
  private ffprobePath: string;

  constructor() {
    const env = getEnv();
    this.ffmpegPath = env.ffmpegPath;
    this.ffprobePath = env.ffprobePath;
  }

  /**
   * Check if FFmpeg is installed
   */
  async isInstalled(): Promise<boolean> {
    try {
      await execFileAsync(this.ffmpegPath, ['-version'], { timeout: 10000 });
      return true;
    } catch (error) {
      logger.error('FFmpeg not found:', error);
      return false;
    }
  }

  /**
   * Get video duration
   */
  async getDuration(filePath: string): Promise<number> {
    const info = await this.getInfo(filePath);
    return info.duration || 0;
  }

  /**
   * Convert/process video
   */
  async convert(options: ConversionOptions): Promise<void> {
    const duration = await this.getDuration(options.inputPath).catch(() => 0);

    return new Promise((resolve, reject) => {
      const {
        inputPath,
        outputPath,
        format,
        quality = 'medium',
        audioOnly = false,
        onProgress,
      } = options;

      const env = getEnv();
      const args = this.buildArgs(inputPath, outputPath, format, quality, audioOnly);
      const child = spawn(this.ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
      const timeout = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`FFmpeg timed out after ${env.downloadTimeout}ms`));
      }, env.downloadTimeout);

      let stderr = '';
      let settled = false;

      child.stderr.on('data', (chunk) => {
        const text = chunk.toString();
        stderr += text;

        if (!duration) return;
        const match = text.match(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/);
        if (!match) return;

        const seconds =
          Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
        const progress = Math.min(99, Math.max(0, (seconds / duration) * 100));
        Promise.resolve(onProgress?.(progress)).catch((error) => {
          logger.warn('Failed to persist FFmpeg progress:', error);
        });
      });

      child.on('error', (error) => {
        clearTimeout(timeout);
        settled = true;
        reject(new Error(`Failed to launch FFmpeg: ${error.message}`));
      });

      child.on('close', (code) => {
        clearTimeout(timeout);
        if (settled) return;

        if (code !== 0) {
          logger.error(`FFmpeg conversion failed with code ${code}: ${stderr}`);
          reject(new Error(`FFmpeg conversion failed with exit code ${code}`));
          return;
        }

        Promise.resolve(onProgress?.(100))
          .then(() => resolve())
          .catch(reject);
      });
    });
  }

  /**
   * Build FFmpeg command
   */
  private buildArgs(
    inputPath: string,
    outputPath: string,
    format: string,
    quality: string,
    audioOnly: boolean
  ): string[] {
    const args = ['-y', '-i', inputPath];

    if (audioOnly) {
      // Audio only extraction
      const audioBitrate = quality === 'high' ? '320k' : quality === 'medium' ? '192k' : '128k';
      args.push('-vn', '-map', 'a:0', '-b:a', audioBitrate);
    } else {
      // Video conversion
      const videoBitrate = quality === 'high' ? '5000k' : quality === 'medium' ? '2500k' : '1000k';
      const preset = quality === 'high' ? 'medium' : quality === 'medium' ? 'fast' : 'ultrafast';

      args.push('-c:v', 'libx264', '-preset', preset, '-b:v', videoBitrate);
      args.push('-c:a', 'aac', '-b:a', '128k');
    }

    if (format === 'mp3') {
      args.push('-f', 'mp3');
    }

    args.push(outputPath);
    return args;
  }

  /**
   * Extract thumbnail from video
   */
  async extractThumbnail(inputPath: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(this.ffmpegPath, [
        '-y',
        '-i',
        inputPath,
        '-ss',
        '00:00:01.000',
        '-vf',
        'scale=320:180',
        '-vframes',
        '1',
        outputPath,
      ]);

      child.on('error', reject);
      child.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Thumbnail extraction failed with exit code ${code}`));
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Get video info (duration, resolution, etc)
   */
  async getInfo(filePath: string): Promise<any> {
    const { stdout } = await execFileAsync(
      this.ffprobePath,
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration:stream=width,height',
        '-of',
        'json',
        filePath,
      ],
      { encoding: 'utf-8', timeout: 30000 }
    );

    const parsed = JSON.parse(stdout);
    const videoStream = parsed.streams?.find((stream: any) => stream.width && stream.height);

    return {
      duration: Number(parsed.format?.duration || 0),
      resolution: videoStream
        ? { width: Number(videoStream.width), height: Number(videoStream.height) }
        : null,
    };
  }
}

export const ffmpegService = new FFmpegService();

export default ffmpegService;
