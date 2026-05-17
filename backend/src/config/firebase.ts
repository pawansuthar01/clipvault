/**
 * Firebase Admin Configuration
 */

import * as admin from 'firebase-admin';
import path from 'path';
import { logger } from '@/utils/logger';

const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './serviceAccountKey.json';

let serviceAccount;

try {
  // Try to load from file if path provided
  if (serviceAccountPath.endsWith('.json')) {
    serviceAccount = require(path.resolve(serviceAccountPath));
  } else {
    // Try to parse from environment variable JSON
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
  }
} catch (error) {
  logger.warn('Could not load Firebase service account from file, using environment variables');
  serviceAccount = {
    type: 'service_account',
    project_id: process.env.FIREBASE_PROJECT_ID,
    private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
    private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
    client_id: process.env.FIREBASE_CLIENT_ID,
    auth_uri: 'https://accounts.google.com/o/oauth2/auth',
    token_uri: 'https://oauth2.googleapis.com/token',
  };
}

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
    projectId: process.env.FIREBASE_PROJECT_ID,
    databaseURL: process.env.FIREBASE_DATABASE_URL,
  });
}

export const firebaseAuth = admin.auth();

export default admin;
