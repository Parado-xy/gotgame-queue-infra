import express from "express"; 
import redisClient, {initializeRedis} from "../databases/redis.databases.js";
import axios from "axios";
import { checkVideoExists, getSignedVideoUrl } from "./services/s3.service.js";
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
    
    if (!videoId || !userId) {
        return res.status(400).json({ error: "Missing videoId or userId" });
    }

    try {
        // Check if video exists in S3 before processing
        const videoCheck = await checkVideoExists(videoId);
        if (!videoCheck.exists) {
            return res.status(404).json({ error: "Video not found in storage" });
        }
        // Get signed URL for the video
        const signedUrlResult = await getSignedVideoUrl(videoId);
        if (!signedUrlResult.success) {
            return res.status(500).json({ error: "Failed to generate video access URL" });
        }

        // Send request to model API with webhook URL and video URL
        await axios.post(MODEL_ENDPOINT, {
            videoId,
            userId,
            videoUrl: signedUrlResult.url,
            webhookUrl: WEB_HOOK_URL,
            jobId: `${videoId}-${userId}-${Date.now()}`
        });

        // Respond immediately to primary server
        res.status(202).json({ 
            message: "Video processing started",
            status: "processing"
        });

    } catch (error) {
        console.error("Failed to start processing:", error);
        res.status(500).json({ error: "Failed to start video processing" });
    }
});

// Webhook endpoint for model server to call when processing is complete
server.post("/webhook/model-complete", async (req, res) => {
    const { videoId, userId, modelOutput, jobId, status } = req.body;
    
    if (!videoId || !userId) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    try {
        // Push model results to Redis queue for primary server to consume
        await redisClient.lpush(QUEUE_KEY, JSON.stringify({
            videoId,
            userId,
            modelOutput,
            jobId,
            status,
            completedAt: new Date().toISOString()
        }));

        console.log(`Processing completed for video ${videoId}, user ${userId}`);
        
        // Acknowledge webhook receipt
        res.status(200).json({ 
            message: "Results received and queued",
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error("Failed to queue results:", error);
        res.status(500).json({ error: "Failed to process webhook" });
    }
});


// Health check endpoint
server.get("/health", (req, res) => {
    // NOTE: This is basically a placeholder
    res.json({ 
        status: "healthy", 
        timestamp: new Date().toISOString(),
        redisConnected: redisClient.status === 'ready'
    });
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
