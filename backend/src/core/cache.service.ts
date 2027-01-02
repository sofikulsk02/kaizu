import { Redis } from "@upstash/redis";
import { upstashRedisRestUrl, upstashRedisRestToken } from "../config";

let redisClient: Redis | null = null;
let isRedisAvailable = false;

if (upstashRedisRestUrl && upstashRedisRestToken) {
  try {
    redisClient = new Redis({
      url: upstashRedisRestUrl,
      token: upstashRedisRestToken,
    });
    isRedisAvailable = true;
    console.log("⚡ [Cache] Upstash Redis client initialized successfully.");
  } catch (err) {
    console.warn("⚠️ [Cache] Failed to initialize Upstash Redis:", err);
    redisClient = null;
    isRedisAvailable = false;
  }
} else {
  console.log("ℹ️ [Cache] Upstash Redis not configured; using fast in-memory L1 cache.");
}

// Fast in-process L1 memory cache (ideal for single-user / single-instance Render deployment)
const MAX_LOCAL_CACHE_ENTRIES = 500;
const localCache = new Map<string, { value: any; expiresAt: number }>();

function getLocal<T>(key: string): T | null {
  const entry = localCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    localCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setLocal<T>(key: string, value: T, ttlSeconds: number): void {
  if (localCache.size >= MAX_LOCAL_CACHE_ENTRIES) {
    const oldestKey = localCache.keys().next().value;
    if (oldestKey !== undefined) {
      localCache.delete(oldestKey);
    }
  }
  localCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

function delLocalPattern(pattern: string): void {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  const regex = new RegExp(`^${escaped}$`);
  for (const key of localCache.keys()) {
    if (regex.test(key)) {
      localCache.delete(key);
    }
  }
}

export class CacheService {
  /**
   * Check if external Redis is configured and available
   */
  public static isConnected(): boolean {
    return isRedisAvailable && redisClient !== null;
  }

  /**
   * Get parsed JSON data from L1 memory cache first, then Redis if connected
   */
  public static async get<T>(key: string): Promise<T | null> {
    const memHit = getLocal<T>(key);
    if (memHit !== null) {
      return memHit;
    }

    if (!this.isConnected() || !redisClient) return null;
    try {
      const data = await redisClient.get<T>(key);
      if (data !== null && data !== undefined) {
        setLocal(key, data, 120);
        return data as T;
      }
      return null;
    } catch (error) {
      console.warn(`⚠️ [Cache Get Error] Key: "${key}":`, error);
      return null;
    }
  }

  /**
   * Store data in L1 memory cache and Redis (if connected) with TTL in seconds
   */
  public static async set<T>(key: string, value: T, ttlSeconds: number = 300): Promise<void> {
    setLocal(key, value, ttlSeconds);

    if (!this.isConnected() || !redisClient) return;
    try {
      await redisClient.set(key, value, { ex: ttlSeconds });
    } catch (error) {
      console.warn(`⚠️ [Cache Set Error] Key: "${key}":`, error);
    }
  }

  /**
   * Delete a single cache key from both L1 memory and Redis
   */
  public static async del(key: string): Promise<void> {
    localCache.delete(key);

    if (!this.isConnected() || !redisClient) return;
    try {
      await redisClient.del(key);
    } catch (error) {
      console.warn(`⚠️ [Cache Del Error] Key: "${key}":`, error);
    }
  }

  /**
   * Delete multiple keys matching a wildcard pattern from both L1 memory and Redis
   */
  public static async delPattern(pattern: string): Promise<void> {
    delLocalPattern(pattern);

    if (!this.isConnected() || !redisClient) return;
    try {
      const keys = await redisClient.keys(pattern);
      if (keys && keys.length > 0) {
        await redisClient.del(...keys);
      }
    } catch (error) {
      console.warn(`⚠️ [Cache DelPattern Error] Pattern: "${pattern}":`, error);
    }
  }

  /**
   * High-level cache fetcher (L1 memory + Redis): returns cached data if available;
   * otherwise calls fetchFn, caches result, and returns it.
   */
  public static async fetchOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number = 300
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const fresh = await fetchFn();
    if (fresh !== null && fresh !== undefined) {
      setLocal(key, fresh, ttlSeconds);
      if (this.isConnected()) {
        this.set(key, fresh, ttlSeconds).catch(() => {});
      }
    }
    return fresh;
  }

  /**
   * Process-local memory-only cache fetcher (never sent to external Redis; ideal for decrypted secrets).
   */
  public static async fetchOrSetLocal<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number = 300
  ): Promise<T> {
    const cached = getLocal<T>(key);
    if (cached !== null) {
      return cached;
    }

    const fresh = await fetchFn();
    if (fresh !== null && fresh !== undefined) {
      setLocal(key, fresh, ttlSeconds);
    }
    return fresh;
  }

  public static async invalidateUserProfile(userId: string): Promise<void> {
    await this.del(`kaizu:user:${userId}:profile`);
  }

  public static async invalidateUserSubjects(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:subjects*`);
  }

  public static async invalidateUserGoals(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:goals*`);
  }

  public static async invalidateUserProjects(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:projects*`);
  }

  public static async invalidateUserDailyTasks(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:dailyTasks*`);
  }

  public static async invalidateUserThoughts(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:thoughts*`);
  }

  public static async invalidateUserSecurity(userId: string): Promise<void> {
    delLocalPattern(`kaizu:user:${userId}:security*`);
  }

  public static async invalidateUserBudget(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:budget*`);
  }

  public static async invalidateUserBucketList(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:bucketList*`);
  }

  public static async invalidateUserAll(userId: string): Promise<void> {
    await this.delPattern(`kaizu:user:${userId}:*`);
  }
}
