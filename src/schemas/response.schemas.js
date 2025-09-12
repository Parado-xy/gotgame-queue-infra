/**
 * @fileoverview Standardized Response Schemas
 * 
 * This module provides standardized response formats for all API endpoints
 * to ensure consistency across the application.
 */

/**
 * Creates a standardized success response
 * @param {*} data - The response data
 * @param {string} message - Optional success message
 * @param {Object} meta - Optional metadata
 * @returns {Object} Standardized success response
 */
export const createSuccessResponse = (data = null, message = null, meta = {}) => {
    const response = {
        success: true,
        timestamp: new Date().toISOString()
    };

    if (data !== null) {
        response.data = data;
    }

    if (message) {
        response.message = message;
    }

    if (Object.keys(meta).length > 0) {
        response.meta = meta;
    }

    return response;
};

/**
 * Creates a standardized error response
 * @param {string} error - Error message
 * @param {string} code - Error code
 * @param {Object} details - Additional error details
 * @returns {Object} Standardized error response
 */
export const createErrorResponse = (error, code = 'INTERNAL_ERROR', details = {}) => {
    const response = {
        success: false,
        error: {
            message: error,
            code,
            timestamp: new Date().toISOString()
        }
    };

    if (Object.keys(details).length > 0) {
        response.error.details = details;
    }

    return response;
};

/**
 * Standard error codes used throughout the application
 */
export const ERROR_CODES = {
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    NOT_FOUND: 'NOT_FOUND',
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
    VIDEO_NOT_FOUND: 'VIDEO_NOT_FOUND',
    PROCESSING_FAILED: 'PROCESSING_FAILED',
    QUEUE_ERROR: 'QUEUE_ERROR',
    S3_ERROR: 'S3_ERROR'
};

/**
 * Standard HTTP status codes mapped to error types
 */
export const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    ACCEPTED: 202,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    INTERNAL_SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503
};