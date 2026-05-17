import { Collection, Db, MongoClient } from 'mongodb';
import { getEnv } from '@/config/env';
import { logger } from '@/utils/logger';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectMongo(): Promise<Db> {
  if (db) return db;

  const env = getEnv();
  client = new MongoClient(env.mongoUri, {
    maxPoolSize: 20,
  });

  await client.connect();
  db = client.db(env.mongoDbName);

  await Promise.all([
    db.collection('downloads').createIndex({ downloadId: 1 }, { unique: true }),
    db.collection('downloads').createIndex({ userId: 1, createdAt: -1 }),
    db.collection('downloads').createIndex({ userId: 1, status: 1 }),
    db.collection('downloads').createIndex({ status: 1, updatedAt: -1 }),
    db.collection('mediaCache').createIndex({ userId: 1, urlHash: 1 }, { unique: true }),
    db.collection('mediaCache').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('users').createIndex({ uid: 1 }, { unique: true }),
    db.collection('appConfig').createIndex({ key: 1 }, { unique: true }),
  ]);

  logger.info(`MongoDB connected: ${env.mongoDbName}`);
  return db;
}

export function getMongoDb(): Db {
  if (!db) {
    throw new Error('MongoDB not initialized');
  }
  return db;
}

export function getDownloadsCollection(): Collection {
  return getMongoDb().collection('downloads');
}

export function getUsersCollection(): Collection {
  return getMongoDb().collection('users');
}

export function getAppConfigCollection(): Collection {
  return getMongoDb().collection('appConfig');
}

export function getMediaCacheCollection(): Collection {
  return getMongoDb().collection('mediaCache');
}

export function isMongoConnected(): boolean {
  return Boolean(client && db);
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

export default connectMongo;
