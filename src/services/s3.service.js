import { S3Client, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { 
    AWS_REGION,
    AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY,
    S3_BUCKET_NAME 
} from "../env.js";
import { createServiceSuccess, createServiceError, SERVICE_ERROR_CODES } from "../schemas/service.schemas.js";

const s3Client = new S3Client({
    region: AWS_REGION,
    credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
    },
});

export const getVideoFromS3 = async (videoId) => {
    try {
        const getObjectParams = {
            Bucket: S3_BUCKET_NAME,
            Key: videoId,
        };

        const command = new GetObjectCommand(getObjectParams);
        const response = await s3Client.send(command);
        
        return createServiceSuccess(
            {
                videoStream: response.Body,
                metadata: {
                    contentType: response.ContentType,
                    contentLength: response.ContentLength,
                    lastModified: response.LastModified,
                    etag: response.ETag
                }
            }
        );
    } catch (error) {
        console.error(`Failed to get video ${videoId} from S3:`, error);
        
        const errorCode = error.name === 'NoSuchKey' 
            ? SERVICE_ERROR_CODES.S3_OBJECT_NOT_FOUND
            : error.name === 'AccessDenied'
            ? SERVICE_ERROR_CODES.S3_ACCESS_DENIED
            : SERVICE_ERROR_CODES.S3_CONNECTION_ERROR;
            
        return createServiceError(
            error.message,
            errorCode,
            { videoId, originalError: error.name }
        );
    }
};

export const checkVideoExists = async (videoId) => {
    try {
        const headParams = {
            Bucket: S3_BUCKET_NAME,
            Key: videoId,
        };

        const command = new HeadObjectCommand(headParams);
        const response = await s3Client.send(command);
        
        return createServiceSuccess(
            {
                exists: true,
                metadata: {
                    contentType: response.ContentType,
                    contentLength: response.ContentLength,
                    lastModified: response.LastModified,
                    etag: response.ETag
                }
            }
        );
    } catch (error) {
        if (error.name === 'NotFound' || error.name === 'NoSuchKey') {
            return createServiceError(
                'Video not found in storage',
                SERVICE_ERROR_CODES.S3_OBJECT_NOT_FOUND,
                { videoId }
            );
        }
        
        console.error(`Failed to check video ${videoId} existence:`, error);
        
        const errorCode = error.name === 'AccessDenied'
            ? SERVICE_ERROR_CODES.S3_ACCESS_DENIED
            : SERVICE_ERROR_CODES.S3_CONNECTION_ERROR;
            
        return createServiceError(
            error.message,
            errorCode,
            { videoId, originalError: error.name }
        );
    }
};

export const getSignedVideoUrl = async (videoId, expiresIn = 3600) => {
    try {
        const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
        
        const getObjectParams = {
            Bucket: S3_BUCKET_NAME,
            Key: videoId,
        };

        const command = new GetObjectCommand(getObjectParams);
        const signedUrl = await getSignedUrl(s3Client, command, { expiresIn });
        
        return createServiceSuccess(
            {
                url: signedUrl,
                expiresIn,
                expiresAt: new Date(Date.now() + (expiresIn * 1000)).toISOString()
            }
        );
    } catch (error) {
        console.error(`Failed to generate signed URL for video ${videoId}:`, error);
        
        const errorCode = error.name === 'AccessDenied'
            ? SERVICE_ERROR_CODES.S3_ACCESS_DENIED
            : SERVICE_ERROR_CODES.S3_CONNECTION_ERROR;
            
        return createServiceError(
            error.message,
            errorCode,
            { videoId, originalError: error.name }
        );
    }
};

export default {
    getVideoFromS3,
    checkVideoExists,
    getSignedVideoUrl
};