/**
 * ErrorBoundary - Catches and displays errors gracefully
 */

import React, { ReactNode } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      errorInfo,
    });

    // Call optional error handler
    this.props.onError?.(error, errorInfo);

    // Log error for debugging
    console.error('ErrorBoundary caught:', error);
    console.error('Component Stack:', errorInfo.componentStack);
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <SafeAreaView style={styles.container}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            {/* Error Icon */}
            <View style={styles.iconContainer}>
              <Ionicons name="alert-circle" size={64} color={colors.red} />
            </View>

            {/* Error Title */}
            <Text style={styles.title}>Something went wrong</Text>

            {/* Error Message */}
            {__DEV__ && this.state.error && (
              <Text style={styles.message}>{this.state.error.toString()}</Text>
            )}

            {/* Stack Trace (Dev Only) */}
            {__DEV__ && this.state.errorInfo && (
              <View style={styles.stackTraceContainer}>
                <Text style={styles.stackTraceTitle}>Stack Trace:</Text>
                <Text style={styles.stackTrace}>{this.state.errorInfo.componentStack}</Text>
              </View>
            )}

            {/* Help Text */}
            <Text style={styles.helpText}>
              We've encountered an unexpected error. Try restarting the app or clearing the cache.
            </Text>
          </ScrollView>

          {/* Action Button */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                pressed && styles.buttonPressed,
              ]}
              onPress={this.handleReset}
            >
              <Ionicons name="refresh" size={18} color="white" />
              <Text style={styles.buttonText}>Try Again</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxxl,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${colors.red}15`,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.size.xxxl,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  message: {
    fontSize: typography.size.base,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  stackTraceContainer: {
    backgroundColor: 'white',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    ...shadows.sm,
    marginTop: spacing.lg,
  },
  stackTraceTitle: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
    color: colors.textPrimary,
    textTransform: 'uppercase',
  },
  stackTrace: {
    fontSize: typography.size.xs,
    color: colors.red,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  helpText: {
    fontSize: typography.size.sm,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.lg,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.red,
    borderRadius: borderRadius.lg,
    ...shadows.md,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold as any,
    color: 'white',
  },
});
