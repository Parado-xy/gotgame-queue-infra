/**
 * @fileoverview Environment Configuration Module
 *
 * This module handles loading and exporting environment variables for theHub application.
 * It uses dotenv to load environment-specific configuration from local environment files
 * based on the current NODE_ENV setting.
 *
 * @module env
 * @requires dotenv
 */

import { config } from "dotenv";

/**
 * Configure dotenv to read the environment-specific .env file
 * The path is determined dynamically based on the current NODE_ENV value
 * Falls back to "development" if NODE_ENV is not specified
 */
config({
  // eslint-disable-next-line no-undef
  path: `./.env`,
});

export const {
  PORT,
  NODE_ENV,
  VERSION,
  REDIS_HOST,
  REDIS_PORT,
  REDIS_PASSWORD,
  REDIS_USERNAME,
  ACCOUNT_SID,
  MODEL_ENDPOINT,
  WEB_HOOK_URL,
  QUEUE_KEY,
  AWS_REGION,
  AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY,
  S3_BUCKET_NAME
} = process.env;
