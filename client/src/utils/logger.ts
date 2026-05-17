/**
 * Logging utilities for consistent app logging, debugging, and event tracking
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: number;
  level: LogLevel;
  message: string;
  data?: unknown;
  context?: string;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs: number = 1000;
  private isDevelopment = process.env.NODE_ENV === 'development';

  /**
   * Create a log entry
   */
  private createEntry(level: LogLevel, message: string, data?: unknown, context?: string): LogEntry {
    return {
      timestamp: Date.now(),
      level,
      message,
      data,
      context,
    };
  }

  /**
   * Add log to internal store
   */
  private addLog(entry: LogEntry): void {
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
  }

  /**
   * Format log for console output
   */
  private formatForConsole(entry: LogEntry): string {
    const time = new Date(entry.timestamp).toISOString();
    const context = entry.context ? ` [${entry.context}]` : '';
    return `[${time}] ${entry.level.toUpperCase()}${context}: ${entry.message}`;
  }

  /**
   * Debug level log
   */
  debug(message: string, data?: unknown, context?: string): void {
    const entry = this.createEntry('debug', message, data, context);
    this.addLog(entry);
    if (this.isDevelopment) {
      console.log(this.formatForConsole(entry), data);
    }
  }

  /**
   * Info level log
   */
  info(message: string, data?: unknown, context?: string): void {
    const entry = this.createEntry('info', message, data, context);
    this.addLog(entry);
    console.info(this.formatForConsole(entry), data);
  }

  /**
   * Warn level log
   */
  warn(message: string, data?: unknown, context?: string): void {
    const entry = this.createEntry('warn', message, data, context);
    this.addLog(entry);
    console.warn(this.formatForConsole(entry), data);
  }

  /**
   * Error level log
   */
  error(message: string, data?: unknown, context?: string): void {
    const entry = this.createEntry('error', message, data, context);
    this.addLog(entry);
    console.error(this.formatForConsole(entry), data);
  }

  /**
   * Get all logs
   */
  getLogs(level?: LogLevel): LogEntry[] {
    if (!level) return [...this.logs];
    return this.logs.filter(log => log.level === level);
  }

  /**
   * Get recent logs
   */
  getRecentLogs(count: number = 50): LogEntry[] {
    return this.logs.slice(-count);
  }

  /**
   * Export logs as JSON
   */
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  /**
   * Clear all logs
   */
  clearLogs(): void {
    this.logs = [];
  }

  /**
   * Get log statistics
   */
  getStats(): { total: number; byLevel: Record<LogLevel, number> } {
    const stats = {
      total: this.logs.length,
      byLevel: {
        debug: 0,
        info: 0,
        warn: 0,
        error: 0,
      },
    };

    this.logs.forEach(log => {
      stats.byLevel[log.level]++;
    });

    return stats;
  }

  /**
   * Search logs by message
   */
  searchLogs(query: string): LogEntry[] {
    const lowerQuery = query.toLowerCase();
    return this.logs.filter(log => log.message.toLowerCase().includes(lowerQuery));
  }

  /**
   * Group logs by context
   */
  groupByContext(): Record<string, LogEntry[]> {
    const groups: Record<string, LogEntry[]> = {};
    this.logs.forEach(log => {
      const key = log.context || 'general';
      if (!groups[key]) groups[key] = [];
      groups[key].push(log);
    });
    return groups;
  }

  /**
   * Create child logger with context
   */
  createChildLogger(context: string) {
    return {
      debug: (msg: string, data?: unknown) => this.debug(msg, data, context),
      info: (msg: string, data?: unknown) => this.info(msg, data, context),
      warn: (msg: string, data?: unknown) => this.warn(msg, data, context),
      error: (msg: string, data?: unknown) => this.error(msg, data, context),
    };
  }
}

// Create singleton instance
export const logger = new Logger();

/**
 * Performance monitoring utility
 */
class PerformanceMonitor {
  private marks: Map<string, number> = new Map();
  private measures: Map<string, number[]> = new Map();

  /**
   * Start marking a performance point
   */
  start(label: string): void {
    this.marks.set(label, performance.now());
    logger.debug(`Performance mark started: ${label}`);
  }

  /**
   * End marking and record duration
   */
  end(label: string): number {
    const startTime = this.marks.get(label);
    if (!startTime) {
      logger.warn(`No start mark found for: ${label}`);
      return 0;
    }

    const duration = performance.now() - startTime;
    if (!this.measures.has(label)) {
      this.measures.set(label, []);
    }
    this.measures.get(label)!.push(duration);

    logger.debug(`Performance mark ended: ${label} (${duration.toFixed(2)}ms)`);
    this.marks.delete(label);

    return duration;
  }

  /**
   * Get average duration for a label
   */
  getAverage(label: string): number {
    const measurements = this.measures.get(label);
    if (!measurements || measurements.length === 0) return 0;

    const total = measurements.reduce((sum, duration) => sum + duration, 0);
    return total / measurements.length;
  }

  /**
   * Get all measurements
   */
  getMeasurements(label?: string): Record<string, unknown> {
    if (label) {
      const measurements = this.measures.get(label);
      return {
        label,
        count: measurements?.length || 0,
        average: this.getAverage(label),
        measurements: measurements || [],
      };
    }

    const result: Record<string, unknown> = {};
    this.measures.forEach((measurements, lbl) => {
      result[lbl] = {
        count: measurements.length,
        average: this.getAverage(lbl),
        min: Math.min(...measurements),
        max: Math.max(...measurements),
      };
    });
    return result;
  }

  /**
   * Clear measurements
   */
  clear(): void {
    this.marks.clear();
    this.measures.clear();
  }

  /**
   * Create scoped timer
   */
  createTimer(label: string) {
    return {
      mark: () => this.start(label),
      end: () => this.end(label),
    };
  }
}

export const performanceMonitor = new PerformanceMonitor();

/**
 * Event tracking utility for analytics
 */
class EventTracker {
  private events: Array<{
    name: string;
    properties?: Record<string, unknown>;
    timestamp: number;
  }> = [];

  private maxEvents = 500;

  /**
   * Track an event
   */
  trackEvent(eventName: string, properties?: Record<string, unknown>): void {
    const event = {
      name: eventName,
      properties,
      timestamp: Date.now(),
    };

    this.events.push(event);
    if (this.events.length > this.maxEvents) {
      this.events.shift();
    }

    logger.debug(`Event tracked: ${eventName}`, properties);
  }

  /**
   * Track screen view
   */
  trackScreenView(screenName: string): void {
    this.trackEvent('screen_view', { screen: screenName });
  }

  /**
   * Track user action
   */
  trackAction(action: string, metadata?: Record<string, unknown>): void {
    this.trackEvent('user_action', { action, ...metadata });
  }

  /**
   * Track error event
   */
  trackError(error: Error | string, context?: Record<string, unknown>): void {
    this.trackEvent('error', {
      message: typeof error === 'string' ? error : error.message,
      ...context,
    });
  }

  /**
   * Get all events
   */
  getEvents(eventName?: string): Array<any> {
    if (!eventName) return [...this.events];
    return this.events.filter(e => e.name === eventName);
  }

  /**
   * Get event statistics
   */
  getStats(): Record<string, number> {
    const stats: Record<string, number> = {};
    this.events.forEach(event => {
      stats[event.name] = (stats[event.name] || 0) + 1;
    });
    return stats;
  }

  /**
   * Clear events
   */
  clearEvents(): void {
    this.events = [];
  }

  /**
   * Export events as JSON
   */
  exportEvents(): string {
    return JSON.stringify(this.events, null, 2);
  }
}

export const eventTracker = new EventTracker();
