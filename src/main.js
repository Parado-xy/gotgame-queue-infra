import express from "express"; 
import redisClient, {initializeRedis} from "../databases/redis.databases.js";
import axios from "axios";
import { checkVideoExists, getSignedVideoUrl } from "./services/s3.service.js";
import { 
    createSuccessResponse, 
    createErrorResponse, 
    ERROR_CODES, 
    HTTP_STATUS 
} from "./schemas/response.schemas.js";
import { 
    validateRequest, 
    PROCESS_VIDEO_SCHEMA, 
    MODEL_WEBHOOK_SCHEMA 
} from "./schemas/request.schemas.js";
import { PORT,
    MODEL_ENDPOINT,
    WEB_HOOK_URL,
    QUEUE_KEY
 } from "./env.js";

// The express server. 
const server = express();

// Use middlewares. 
server.use(express.json());

// POST endpoint to receive video processing requests from primary server
server.post("/api/process-video", async (req, res) => {
    const { videoId, userId } = req.body;
    
    // Validate request
    const validation = validateRequest(req.body, PROCESS_VIDEO_SCHEMA);
    if (!validation.isValid) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json(
            createErrorResponse(
                "Request validation failed", 
                ERROR_CODES.VALIDATION_ERROR, 
                { validationErrors: validation.errors }
            )
        );
    }

    try {
        // Check if video exists in S3 before processing
        const videoCheck = await checkVideoExists(videoId);
        if (!videoCheck.success) {
            return res.status(HTTP_STATUS.NOT_FOUND).json(
                createErrorResponse(
                    "Video not found in storage", 
                    ERROR_CODES.VIDEO_NOT_FOUND
                )
            );
        }
        // Get signed URL for the video
        const signedUrlResult = await getSignedVideoUrl(videoId);
        if (!signedUrlResult.success) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(
                createErrorResponse(
                    "Failed to generate video access URL", 
                    ERROR_CODES.S3_ERROR
                )
            );
        }

        // Send request to model API with webhook URL and video URL
        const jobId = `${videoId}-${userId}-${Date.now()}`;
        await axios.post(MODEL_ENDPOINT, {
            videoId,
            userId,
            videoUrl: signedUrlResult.data.url,
            webhookUrl: WEB_HOOK_URL,
            jobId
        });

        // Respond immediately to primary server
        res.status(HTTP_STATUS.ACCEPTED).json(
            createSuccessResponse(
                { jobId, status: "processing" },
                "Video processing started"
            )
        );

    } catch (error) {
        console.error("Failed to start video processing:", error);
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(
            createErrorResponse(
                "Failed to start video processing", 
                ERROR_CODES.PROCESSING_FAILED,
                { originalError: error.message }
            )
        );
    }
});

// Webhook endpoint for model server to call when processing is complete
server.post("/webhook/model-complete", async (req, res) => {
    const { videoId, userId, modelOutput, jobId, status } = req.body;
    
    // Validate request
    const validation = validateRequest(req.body, MODEL_WEBHOOK_SCHEMA);
    if (!validation.isValid) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json(
            createErrorResponse(
                "Request validation failed", 
                ERROR_CODES.VALIDATION_ERROR, 
                { validationErrors: validation.errors }
            )
        );
    }

    try {
        // Push model results to Redis queue for primary server to consume
        const queueData = {
            videoId,
            userId,
            modelOutput,
            jobId,
            status,
            completedAt: new Date().toISOString()
        };
        
        await redisClient.lpush(QUEUE_KEY, JSON.stringify(queueData));
        
        // Acknowledge webhook receipt
        res.status(HTTP_STATUS.OK).json(
            createSuccessResponse(
                { queuedAt: queueData.completedAt },
                "Results received and queued"
            )
        );

    } catch (error) {
        console.error("Failed to process webhook:", error);
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(
            createErrorResponse(
                "Failed to process webhook", 
                ERROR_CODES.QUEUE_ERROR,
                { originalError: error.message }
            )
        );
    }
});


// Health check endpoint
server.get("/health", (req, res) => {
    const healthData = {
        status: "healthy",
        services: {
            redis: redisClient.status === 'ready'
        },
        uptime: process.uptime()
    };
    
    res.status(HTTP_STATUS.OK).json(
        createSuccessResponse(healthData, "Service is healthy")
    );
});

// Set server to listen. 
server.listen(PORT, async () => {
  console.log(`Queue service running at http://localhost:${PORT}`);
  console.log(`Webhook endpoint: ${WEB_HOOK_URL}`);

  // Initialize Redis connection
  const redisReady = await initializeRedis();
  if (!redisReady) {
    console.error("Failed to connect to Redis - exiting");
    process.exit(1);
  }
});
