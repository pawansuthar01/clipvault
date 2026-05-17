/**
 * Error handling utilities for consistent error processing and user-friendly messages
 */

export type ErrorType =
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'STORAGE_ERROR'
  | 'PERMISSION_ERROR'
  | 'NOT_FOUND_ERROR'
  | 'TIMEOUT_ERROR'
  | 'UNKNOWN_ERROR';

export interface AppError {
  type: ErrorType;
  message: string;
  userMessage: string;
  code?: string;
  originalError?: Error;
  timestamp: number;
}

export const errorHandler = {
  /**
   * Categorize error by type
   */
  categorizeError: (error: unknown): ErrorType => {
    if (error instanceof Error) {
      const message = error.message.toLowerCase();

      if (message.includes('validation') || message.includes('invalid')) {
        return 'VALIDATION_ERROR';
      }
      if (message.includes('network') || message.includes('fetch')) {
        return 'NETWORK_ERROR';
      }
      if (message.includes('storage') || message.includes('storage')) {
        return 'STORAGE_ERROR';
      }
      if (message.includes('permission') || message.includes('denied')) {
        return 'PERMISSION_ERROR';
      }
      if (message.includes('not found') || message.includes('404')) {
        return 'NOT_FOUND_ERROR';
      }
      if (message.includes('timeout')) {
        return 'TIMEOUT_ERROR';
      }
    }

    return 'UNKNOWN_ERROR';
  },

  /**
   * Get user-friendly message for error
   */
  getUserMessage: (errorType: ErrorType): string => {
    const messages: Record<ErrorType, string> = {
      VALIDATION_ERROR: 'The input provided is invalid. Please check and try again.',
      NETWORK_ERROR: 'Network connection failed. Please check your internet connection.',
      STORAGE_ERROR: 'Failed to save data. Please try again.',
      PERMISSION_ERROR: 'Permission denied. Please grant the required permissions.',
      NOT_FOUND_ERROR: 'The requested item was not found.',
      TIMEOUT_ERROR: 'Request timed out. Please try again.',
      UNKNOWN_ERROR: 'Something went wrong. Please try again.',
    };

    return messages[errorType];
  },

  /**
   * Create a structured app error
   */
  createAppError: (error: unknown, type?: ErrorType): AppError => {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    const errorType = type || errorHandler.categorizeError(error);

    return {
      type: errorType,
      message: errorObj.message,
      userMessage: errorHandler.getUserMessage(errorType),
      originalError: errorObj,
      timestamp: Date.now(),
    };
  },

  /**
   * Check if error is retriable
   */
  isRetriableError: (error: AppError): boolean => {
    const retriableTypes: ErrorType[] = ['NETWORK_ERROR', 'TIMEOUT_ERROR'];
    return retriableTypes.includes(error.type);
  },

  /**
   * Convert error to JSON for logging
   */
  serializeError: (error: AppError): Record<string, unknown> => {
    return {
      type: error.type,
      message: error.message,
      code: error.code,
      timestamp: error.timestamp,
      stack: error.originalError?.stack,
    };
  },

  /**
   * Create error with context
   */
  createErrorWithContext: (
    error: unknown,
    context: Record<string, unknown>,
    type?: ErrorType
  ): AppError & { context: Record<string, unknown> } => {
    const appError = errorHandler.createAppError(error, type);
    return {
      ...appError,
      context,
    };
  },

  /**
   * Extract error message
   */
  getErrorMessage: (error: unknown): string => {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string') return error;
    return 'An unknown error occurred';
  },

  /**
   * Check error is network related
   */
  isNetworkError: (error: unknown): boolean => {
    const message = errorHandler.getErrorMessage(error).toLowerCase();
    return message.includes('network') || message.includes('fetch') || message.includes('request');
  },

  /**
   * Create user-friendly error summary
   */
  createErrorSummary: (error: AppError): {
    title: string;
    message: string;
    action?: string;
  } => {
    const summaries: Record<ErrorType, { title: string; message: string; action?: string }> = {
      VALIDATION_ERROR: {
        title: 'Invalid Input',
        message: error.userMessage,
        action: 'Please check your input and try again',
      },
      NETWORK_ERROR: {
        title: 'Connection Error',
        message: error.userMessage,
        action: 'Check your internet connection and retry',
      },
      STORAGE_ERROR: {
        title: 'Storage Error',
        message: error.userMessage,
        action: 'Please try again or restart the app',
      },
      PERMISSION_ERROR: {
        title: 'Permission Denied',
        message: error.userMessage,
        action: 'Grant permissions in settings to continue',
      },
      NOT_FOUND_ERROR: {
        title: 'Not Found',
        message: error.userMessage,
      },
      TIMEOUT_ERROR: {
        title: 'Request Timeout',
        message: error.userMessage,
        action: 'The request took too long. Please try again',
      },
      UNKNOWN_ERROR: {
        title: 'Error',
        message: error.userMessage,
        action: 'Please try again later',
      },
    };

    return summaries[error.type] || summaries.UNKNOWN_ERROR;
  },

  /**
   * Safe error handler wrapper
   */
  handleSafely: async <T,>(
    fn: () => Promise<T>,
    fallback?: T
  ): Promise<{ data?: T; error?: AppError }> => {
    try {
      const data = await fn();
      return { data };
    } catch (error) {
      if (fallback !== undefined) {
        return { data: fallback };
      }
      return { error: errorHandler.createAppError(error) };
    }
  },

  /**
   * Create retry handler with exponential backoff
   */
  createRetryHandler: (maxAttempts: number = 3, baseDelayMs: number = 1000) => {
    return async <T,>(fn: () => Promise<T>): Promise<T> => {
      let lastError: Error | undefined;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          return await fn();
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));

          if (attempt === maxAttempts) break;

          const delay = baseDelayMs * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      throw lastError || new Error('Max retry attempts reached');
    };
  },

  /**
   * Log error with context
   */
  logError: (error: AppError, context?: string): void => {
    const contextStr = context ? ` [${context}]` : '';
    console.error(`[${error.type}]${contextStr}:`, error.message, {
      code: error.code,
      timestamp: new Date(error.timestamp).toISOString(),
      stack: error.originalError?.stack,
    });
  },

  /**
   * Check for specific error codes
   */
  hasErrorCode: (error: AppError, code: string): boolean => {
    return error.code === code || error.message.includes(code);
  },
};
