/**
 * @fileoverview Service Response Schemas
 * 
 * This module provides standardized response formats for service layer functions
 * to ensure consistency across all services.
 */

/**
 * Creates a standardized service success response
 * @param {*} data - The response data
 * @param {Object} meta - Optional metadata
 * @returns {Object} Standardized service success response
 */
export const createServiceSuccess = (data = null, meta = {}) => {
    const response = {
        success: true
    };

    if (data !== null) {
        response.data = data;
    }

    if (Object.keys(meta).length > 0) {
        response.meta = meta;
    }

    return response;
};

/**
 * Creates a standardized service error response
 * @param {string} error - Error message
 * @param {string} code - Error code
 * @param {Object} details - Additional error details
 * @returns {Object} Standardized service error response
 */
export const createServiceError = (error, code = 'SERVICE_ERROR', details = {}) => {
    const response = {
        success: false,
        error: {
            message: error,
            code
        }
    };

    if (Object.keys(details).length > 0) {
        response.error.details = details;
    }

    return response;
};

/**
 * Service-specific error codes
 */
export const SERVICE_ERROR_CODES = {
    S3_CONNECTION_ERROR: 'S3_CONNECTION_ERROR',
    S3_OBJECT_NOT_FOUND: 'S3_OBJECT_NOT_FOUND',
    S3_ACCESS_DENIED: 'S3_ACCESS_DENIED',
    S3_INVALID_BUCKET: 'S3_INVALID_BUCKET',
    REDIS_CONNECTION_ERROR: 'REDIS_CONNECTION_ERROR',
    REDIS_OPERATION_FAILED: 'REDIS_OPERATION_FAILED',
    EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
    VALIDATION_ERROR: 'VALIDATION_ERROR'
};