/**
 * Authentication Service
 * Handles Firebase authentication with Google Sign-In
 */

import {
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User,
  getIdToken,
  getIdTokenResult,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/config/firebase';

/**
 * Google Sign-In response type
 */
export interface GoogleSignInResponse {
  user: User;
  idToken: string;
  accessToken?: string;
}

/**
 * Authentication Service
 */
class AuthService {
  /**
   * Sign in with Google credential
   */
  async signInWithGoogle(idToken: string, accessToken?: string): Promise<GoogleSignInResponse> {
    try {
      const credential = GoogleAuthProvider.credential(idToken, accessToken);
      const result = await signInWithCredential(auth, credential);
      const firebaseIdToken = await getIdToken(result.user, true);

      return {
        user: result.user,
        idToken: firebaseIdToken,
        accessToken,
      };
    } catch (error) {
      console.error('Google Sign-In error:', error);
      throw error;
    }
  }

  /**
   * Sign in with Google popup for web builds
   */
  async signInWithGooglePopup(): Promise<GoogleSignInResponse> {
    try {
      const { signInWithPopup } = await import('firebase/auth');
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const firebaseIdToken = await getIdToken(result.user, true);

      return {
        user: result.user,
        idToken: firebaseIdToken,
      };
    } catch (error) {
      console.error('Google web sign-in error:', error);
      throw error;
    }
  }

  /**
   * Sign out current user
   */
  async signOut(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  }

  /**
   * Get current user
   */
  getCurrentUser(): User | null {
    return auth.currentUser;
  }

  /**
   * Get current user ID
   */
  getCurrentUserId(): string | null {
    return auth.currentUser?.uid || null;
  }

  /**
   * Get ID token
   */
  async getIdToken(forceRefresh = false): Promise<string | null> {
    try {
      const token = await getIdToken(auth.currentUser!, forceRefresh);
      return token;
    } catch (error) {
      console.error('Get ID token error:', error);
      return null;
    }
  }

  /**
   * Get ID token result with claims
   */
  async getIdTokenResult(forceRefresh = false) {
    try {
      const result = await getIdTokenResult(auth.currentUser!, forceRefresh);
      return result;
    } catch (error) {
      console.error('Get ID token result error:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return auth.currentUser !== null && auth.currentUser !== undefined;
  }

  /**
   * Listen to auth state changes
   */
  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, callback);
  }

  /**
   * Update user profile
   */
  async updateUserProfile(displayName?: string | null, photoURL?: string | null): Promise<void> {
    try {
      if (!auth.currentUser) throw new Error('No user logged in');

      await updateProfile(auth.currentUser, {
        displayName: displayName ?? auth.currentUser.displayName,
        photoURL: photoURL ?? auth.currentUser.photoURL,
      });
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  }

  /**
   * Enable persistence
   */
  async enablePersistence(): Promise<void> {
    // React Native persistence is configured once in config/firebase.ts.
  }
}

export const authService = new AuthService();

export default authService;
