/**
 * @fileoverview Request Validation Middleware
 * 
 * This module provides Express middleware functions for validating requests
 * against predefined schemas.
 */

import { validateRequest } from '../schemas/request.schemas.js';
import { createErrorResponse, ERROR_CODES, HTTP_STATUS } from '../schemas/response.schemas.js';

/**
 * Creates a validation middleware function for a specific schema
 * @param {Object} schema - The validation schema to use
 * @returns {Function} Express middleware function
 */
export const createValidationMiddleware = (schema) => {
    return (req, res, next) => {
        const validation = validateRequest(req.body, schema);
        
        if (!validation.isValid) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json(
                createErrorResponse(
                    "Request validation failed",
                    ERROR_CODES.VALIDATION_ERROR,
                    { validationErrors: validation.errors }
                )
            );
        }
        
        next();
    };
};

/**
 * Request body validation middleware
 * Expects the schema to be passed in req.validationSchema
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object  
 * @param {Function} next - Express next function
 */
export const validateRequestBody = (req, res, next) => {
    if (!req.validationSchema) {
        return next();
    }
    
    const validation = validateRequest(req.body, req.validationSchema);
    
    if (!validation.isValid) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json(
            createErrorResponse(
                "Request validation failed",
                ERROR_CODES.VALIDATION_ERROR,
                { validationErrors: validation.errors }
            )
        );
    }
    
    next();
};

/**
 * Middleware to set validation schema for a request
 * @param {Object} schema - The validation schema
 * @returns {Function} Express middleware function
 */
export const setValidationSchema = (schema) => {
    return (req, res, next) => {
        req.validationSchema = schema;
        next();
    };
};