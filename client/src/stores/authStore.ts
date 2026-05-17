/**
 * Authentication Store
 * Zustand store for managing authentication state
 */

import { create } from 'zustand';
import { User } from 'firebase/auth';
import { auth } from '@/config/firebase';
import { authService } from '@/services/authService';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: number;
}

export interface AuthStore {
  // State
  user: User | null;
  userProfile: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  idToken: string | null;

  // Actions
  initializeAuth: () => Promise<void>;
  signInWithGoogle: (idToken: string, accessToken?: string) => Promise<void>;
  signInWithGooglePopup: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
  syncUserProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  // State
  user: null,
  userProfile: null,
  isLoading: false,
  isAuthenticated: false,
  error: null,
  idToken: null,

  // Actions
  initializeAuth: async () => {
    set({ isLoading: true });
    try {
      // Enable persistence
      await authService.enablePersistence();

      // Listen to auth state changes
      authService.onAuthStateChanged(async (user) => {
        if (user) {
          const idToken = await authService.getIdToken();
          const userProfile: UserProfile = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            createdAt: user.metadata?.creationTime ? new Date(user.metadata.creationTime).getTime() : Date.now(),
          };
          set({
            user,
            userProfile,
            isAuthenticated: true,
            isLoading: false,
            idToken,
            error: null,
          });
        } else {
          set({
            user: null,
            userProfile: null,
            isAuthenticated: false,
            isLoading: false,
            idToken: null,
          });
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to initialize auth';
      set({ error: message, isLoading: false });
    }
  },

  signInWithGoogle: async (idToken, accessToken) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.signInWithGoogle(idToken, accessToken);
      const userProfile: UserProfile = {
        uid: response.user.uid,
        email: response.user.email,
        displayName: response.user.displayName,
        photoURL: response.user.photoURL,
        createdAt: response.user.metadata?.creationTime ? new Date(response.user.metadata.creationTime).getTime() : Date.now(),
      };
      set({
        user: response.user,
        userProfile,
        isAuthenticated: true,
        isLoading: false,
        idToken: response.idToken,
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to sign in with Google';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  signInWithGooglePopup: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.signInWithGooglePopup();
      const userProfile: UserProfile = {
        uid: response.user.uid,
        email: response.user.email,
        displayName: response.user.displayName,
        photoURL: response.user.photoURL,
        createdAt: response.user.metadata?.creationTime ? new Date(response.user.metadata.creationTime).getTime() : Date.now(),
      };
      set({
        user: response.user,
        userProfile,
        isAuthenticated: true,
        isLoading: false,
        idToken: response.idToken,
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to sign in with Google';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  signOut: async () => {
    set({ isLoading: true, error: null });
    try {
      await authService.signOut();
      set({
        user: null,
        userProfile: null,
        isAuthenticated: false,
        isLoading: false,
        idToken: null,
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to sign out';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  clearError: () => {
    set({ error: null });
  },

  syncUserProfile: async () => {
    try {
      const user = get().user;
      if (!user) return;

      const userProfile: UserProfile = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: user.metadata?.creationTime ? new Date(user.metadata.creationTime).getTime() : Date.now(),
      };
      set({ userProfile });
    } catch (error) {
      console.error('Sync user profile error:', error);
    }
  },
}));
