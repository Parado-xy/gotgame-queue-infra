/**
 * @fileoverview Redis Database Connection Module using ioredis
 */

import IORedis from "ioredis";
import {
  REDIS_HOST,
  REDIS_PORT,
  REDIS_PASSWORD,
  REDIS_USERNAME,
} from "../src/env.js";

// DEBUG: Check what we're actually getting
console.log("REDIS ENVIRONMENT DEBUG:");
console.log("REDIS_HOST:", REDIS_HOST);
console.log("REDIS_HOST type:", typeof REDIS_HOST);
console.log("REDIS_PORT:", REDIS_PORT);
console.log("REDIS_USERNAME:", REDIS_USERNAME);
console.log("REDIS_PASSWORD:", REDIS_PASSWORD ? "***SET***" : "UNDEFINED");

// Stop execution if Redis vars are not set
if (!REDIS_HOST || REDIS_HOST === "undefined") {
  console.error("REDIS_HOST is not set or is undefined!");
  console.error("Current value:", REDIS_HOST);
  process.exit(1);
}

// Global connection state tracker
let isConnected = false;

console.log(`Attempting Redis Cloud connection to ${REDIS_HOST}:${REDIS_PORT}`);

/**
 * Configured Redis client instance using ioredis for Redis Cloud
 */
const redisClient = new IORedis({
  host: REDIS_HOST,
  port: parseInt(REDIS_PORT),
  username: REDIS_USERNAME,
  password: REDIS_PASSWORD,
  maxRetriesPerRequest: null,
  connectTimeout: 30000, // Longer timeout for initial connection
  // TLS options for secure Redis Cloud connections
  tls: REDIS_HOST.includes("redis.cloud") ? {} : undefined,
  // Retry strategy for cloud connections
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

// Detailed connection events
redisClient.on("connect", () => {
  console.log(`Redis connection established to ${REDIS_HOST}:${REDIS_PORT}`);
  isConnected = true;
});

redisClient.on("ready", () => {
  console.log("Redis client is ready to send commands");
  isConnected = true;
});

redisClient.on("error", (error) => {
  console.error("Redis connection error:", error);
  isConnected = false;
});

redisClient.on("close", () => {
  console.log("Redis connection closed");
  isConnected = false;
});

redisClient.on("reconnecting", () => {
  console.log("Redis client reconnecting...");
});

// Export a function to initialize the connection
export async function initializeRedis() {
  try {
    // Test the connection with a PING (ioredis connects automatically)
    const pingResult = await redisClient.ping();
    console.log("Redis PING result:", pingResult);
    return true;
  } catch (error) {
    console.error("Redis initialization failed:", error.message);
    return false;
  }
}

// Helper to check connection status
export function isRedisConnected() {
  return redisClient.status === "ready" && isConnected;
}

export default redisClient;
