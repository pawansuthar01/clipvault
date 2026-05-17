/**
 * Auth Middleware - Firebase JWT verification
 */

import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { firebaseAuth } from '@/config/firebase';
import { getUsersCollection } from '@/config/mongo';
import { logger } from '@/utils/logger';

export interface AuthRequest extends Request {
  userId?: string;
  token?: string;
  firebaseToken?: DecodedIdToken;
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid authorization header' });
      return;
    }

    const token = authHeader.slice(7);
    req.token = token;

    // Verify Firebase token
    const decodedToken = await firebaseAuth.verifyIdToken(token);
    req.userId = decodedToken.uid;
    req.firebaseToken = decodedToken;
    await upsertMongoUser(decodedToken);

    logger.info(`Authenticated user: ${decodedToken.uid}`);
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    res.status(401).json({ error: 'Unauthorized' });
  }
};

/**
 * Optional auth middleware - doesn't fail if no token
 */
export const optionalAuthMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      const decodedToken = await firebaseAuth.verifyIdToken(token);
      req.userId = decodedToken.uid;
      req.firebaseToken = decodedToken;
      await upsertMongoUser(decodedToken);
      logger.debug(`Optional auth - authenticated user: ${decodedToken.uid}`);
    }

    next();
  } catch (error) {
    logger.warn('Optional auth verification failed, continuing as anonymous');
    next();
  }
};

export default authMiddleware;

async function upsertMongoUser(decodedToken: DecodedIdToken): Promise<void> {
  try {
    await getUsersCollection().updateOne(
      { uid: decodedToken.uid },
      {
        $set: {
          uid: decodedToken.uid,
          email: decodedToken.email || null,
          displayName: decodedToken.name || null,
          photoURL: decodedToken.picture || null,
          updatedAt: Date.now(),
        },
        $setOnInsert: {
          createdAt: Date.now(),
        },
      },
      { upsert: true }
    );
  } catch (error) {
    logger.warn(`Failed to sync authenticated user ${decodedToken.uid} to MongoDB:`, error);
  }
}
