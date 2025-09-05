import { S3Client, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { 
    AWS_REGION,
    AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY,
    S3_BUCKET_NAME 
} from "../env.js";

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
        
        return {
            success: true,
            data: response.Body,
            metadata: {
                contentType: response.ContentType,
                contentLength: response.ContentLength,
                lastModified: response.LastModified,
                etag: response.ETag
            }
        };
    } catch (error) {
        console.error(`Failed to get video ${videoId} from S3:`, error);
        return {
            success: false,
            error: error.message,
            code: error.name
        };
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
        
        return {
            exists: true,
            metadata: {
                contentType: response.ContentType,
                contentLength: response.ContentLength,
                lastModified: response.LastModified,
                etag: response.ETag
            }
        };
    } catch (error) {
        if (error.name === 'NotFound') {
            return {
                exists: false,
                error: 'Video not found'
            };
        }
        
        console.error(`Failed to check video ${videoId} existence:`, error);
        return {
            exists: false,
            error: error.message,
            code: error.name
        };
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
        
        return {
            success: true,
            url: signedUrl,
            expiresIn
        };
    } catch (error) {
        console.error(`Failed to generate signed URL for video ${videoId}:`, error);
        return {
            success: false,
            error: error.message,
            code: error.name
        };
    }
};

export default {
    getVideoFromS3,
    checkVideoExists,
    getSignedVideoUrl
};