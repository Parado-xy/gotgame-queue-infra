/**
 * @fileoverview Request Validation Schemas
 * 
 * This module provides request validation schemas and validation functions
 * for all API endpoints.
 */

/**
 * Validates required fields in a request object
 * @param {Object} data - The request data to validate
 * @param {string[]} requiredFields - Array of required field names
 * @returns {Object} Validation result with isValid boolean and errors array
 */
export const validateRequiredFields = (data, requiredFields) => {
    const errors = [];
    
    for (const field of requiredFields) {
        if (!data || data[field] === undefined || data[field] === null || data[field] === '') {
            errors.push(`Missing required field: ${field}`);
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
};

/**
 * Validates field types in a request object
 * @param {Object} data - The request data to validate
 * @param {Object} fieldTypes - Object mapping field names to expected types
 * @returns {Object} Validation result with isValid boolean and errors array
 */
export const validateFieldTypes = (data, fieldTypes) => {
    const errors = [];
    
    for (const [field, expectedType] of Object.entries(fieldTypes)) {
        if (data[field] !== undefined) {
            const actualType = typeof data[field];
            if (actualType !== expectedType) {
                errors.push(`Field '${field}' must be of type ${expectedType}, got ${actualType}`);
            }
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
};

/**
 * Schema for process video request
 */
export const PROCESS_VIDEO_SCHEMA = {
    requiredFields: ['videoId', 'userId'],
    fieldTypes: {
        videoId: 'string',
        userId: 'string'
    }
};

/**
 * Schema for model completion webhook request
 */
export const MODEL_WEBHOOK_SCHEMA = {
    requiredFields: ['videoId', 'userId'],
    fieldTypes: {
        videoId: 'string',
        userId: 'string',
        modelOutput: 'object',
        jobId: 'string',
        status: 'string'
    }
};

/**
 * Validates a request against a schema
 * @param {Object} data - The request data
 * @param {Object} schema - The validation schema
 * @returns {Object} Combined validation result
 */
export const validateRequest = (data, schema) => {
    const requiredValidation = validateRequiredFields(data, schema.requiredFields);
    const typeValidation = validateFieldTypes(data, schema.fieldTypes);
    
    return {
        isValid: requiredValidation.isValid && typeValidation.isValid,
        errors: [...requiredValidation.errors, ...typeValidation.errors]
    };
};