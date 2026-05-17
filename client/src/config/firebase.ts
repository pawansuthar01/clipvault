/**
 * Firebase Configuration
 * Initialize Firebase with your project credentials
 */

import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  initializeAuth,
} from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'YOUR_API_KEY',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'your-project.firebaseapp.com',
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'your-project-id',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'your-project.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:000000000000:web:0000000000000000000000',
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-XXXXXXXXXX',
};

// Initialize Firebase
let app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firebase services
let initializedAuth;
try {
  const authModule = require('firebase/auth') as typeof import('firebase/auth') & {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => any;
  };

  if (!authModule.getReactNativePersistence) {
    throw new Error('React Native Firebase Auth persistence is not available');
  }

  initializedAuth = initializeAuth(app, {
    persistence: authModule.getReactNativePersistence(AsyncStorage),
  });
} catch {
  initializedAuth = getAuth(app);
}

export const auth = initializedAuth;
export const db = getFirestore(app);
export const storage = getStorage(app);

// Enable emulators in development (optional)
const enableEmulators = process.env.NODE_ENV === 'development' && process.env.EXPO_PUBLIC_USE_EMULATORS === 'true';

if (enableEmulators) {
  try {
    if (auth.currentUser === undefined) {
      connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    }
  } catch (e) {
    console.log('Auth emulator already connected');
  }

  try {
    connectFirestoreEmulator(db, 'localhost', 8080);
  } catch (e) {
    console.log('Firestore emulator already connected');
  }

  try {
    connectStorageEmulator(storage, 'localhost', 9199);
  } catch (e) {
    console.log('Storage emulator already connected');
  }
}

export default app;
