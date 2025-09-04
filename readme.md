# GotGame Queue Infrastructure Service

This service acts as a middleware queue system between the primary GotGame server and the AI model API for video processing. It handles asynchronous video processing requests and manages the flow of data through Redis queues.

## Architecture Overview

```
Primary Server → Queue Service → Model API → Queue Service → Redis Queue → Primary Server
```

1. **Primary Server** sends video processing requests
2. **Queue Service** (this service) forwards requests to Model API
3. **Model API** processes video and sends results via webhook
4. **Queue Service** pushes results to Redis queue
5. **Primary Server** subscribes to Redis queue for processed results

## Environment Setup

Create a `.env` file in the root directory with the following variables:

```env
# Server Configuration
PORT=5679
NODE_ENV=development

# Redis Configuration (Required)
REDIS_HOST=your-redis-host.com
REDIS_PORT=14359
REDIS_USERNAME=default
REDIS_PASSWORD=your-redis-password

# Model API Configuration (Required - Replace placeholders)
MODEL_ENDPOINT=https://your-model-api.com/process
WEB_HOOK_URL=https://your-queue-service.com/webhook/model-complete

# Queue Configuration
QUEUE_KEY=gotagme_video_processing_structure

# Optional: Authentication (if needed)
JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=3h
ACCOUNT_SID=your-account-sid
```

### Required Environment Variables

- `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD`: Redis connection details
- `MODEL_ENDPOINT`: URL of your AI model processing API
- `WEB_HOOK_URL`: Public URL where this service can receive webhooks
- `QUEUE_KEY`: Redis key for the processing results queue

## API Endpoints

### 1. Process Video Request
**POST** `/api/process-video`

**Request Body:**
```json
{
  "videoId": "aws-video-id-123",
  "userId": "user-456"
}
```

**Response:**
```json
{
  "message": "Video processing started",
  "status": "processing"
}
```

### 2. Model Completion Webhook
**POST** `/webhook/model-complete`

**Request Body:**
```json
{
  "videoId": "aws-video-id-123",
  "userId": "user-456",
  "modelOutput": { /* AI model results */ },
  "jobId": "aws-video-id-123-user-456-1703123456789",
  "status": "completed"
}
```

### 3. Health Check
**GET** `/health`

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-12-20T10:30:00.000Z",
  "redisConnected": true
}
```

## Service Contracts

### Primary Server Responsibilities

**What the Primary Server MUST do:**

1. **Send Processing Requests:**
   - POST to `/api/process-video` with `videoId` and `userId`
   - Handle 202 responses (processing started) and 4xx/5xx errors

2. **Subscribe to Results Queue:**
   - Listen to Redis list: `gotagme_video_processing_structure`
   - Use `BRPOP` or similar blocking operation to receive results
   - Parse JSON messages with this structure:
   ```json
   {
     "videoId": "string",
     "userId": "string", 
     "modelOutput": "object",
     "jobId": "string",
     "status": "string",
     "completedAt": "ISO timestamp"
   }
   ```

3. **Update Leaderboards:**
   - Process `modelOutput` to update user rankings
   - Handle failed processing (check `status` field)

**Example Primary Server Subscriber Code:**
```javascript
// Primary server should implement something like this
const redis = new Redis(/* your redis config */);

async function subscribeToResults() {
  while (true) {
    try {
      const result = await redis.brpop('gotagme_video_processing_structure', 0);
      const data = JSON.parse(result[1]);
      
      // Update leaderboards with data.modelOutput
      await updateUserRanking(data.userId, data.modelOutput);
      
    } catch (error) {
      console.error('Failed to process result:', error);
    }
  }
}
```

### Model API Responsibilities

**What the Model API MUST do:**

1. **Accept Processing Requests:**
   - Receive POST requests with this payload:
   ```json
   {
     "videoId": "aws-video-id-123",
     "userId": "user-456", 
     "webhookUrl": "https://queue-service.com/webhook/model-complete",
     "jobId": "unique-job-identifier"
   }
   ```

2. **Process Video Data:**
   - Retrieve video from AWS using the provided `videoId`
   - Run AI/ML processing on the video
   - Generate model output/results

3. **Send Webhook Response:**
   - POST to the provided `webhookUrl` when processing completes:
   ```json
   {
     "videoId": "aws-video-id-123",
     "userId": "user-456",
     "modelOutput": {
       "score": 85,
       "analysis": "detailed results",
       "metrics": { /* any relevant data */ }
     },
     "jobId": "unique-job-identifier", 
     "status": "completed" // or "failed"
   }
   ```

4. **Error Handling:**
   - Send webhook with `status: "failed"` if processing fails
   - Include error details in `modelOutput` field if helpful

## Installation & Running

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Set Environment Variables:**
   - Copy `.env.example` to `.env` (if provided)
   - Fill in all required values, especially Redis and Model API endpoints

3. **Start Service:**
   ```bash
   npm start
   # or
   node src/main.js
   ```

4. **Verify Health:**
   ```bash
   curl http://localhost:5679/health
   ```

## Dependencies

- **express**: Web server framework
- **ioredis**: Redis client for queue management  
- **axios**: HTTP client for Model API requests
- **dotenv**: Environment variable management

## Redis Queue Structure

The service uses Redis lists for queue management:

- **Queue Key**: `gotagme_video_processing_structure` (configurable via `QUEUE_KEY`)
- **Operation**: `LPUSH` to add results, `BRPOP` for primary server to consume
- **Message Format**: JSON strings with processing results

## Error Handling

- All endpoints return appropriate HTTP status codes
- Redis connection failures will exit the process
- Model API failures are logged and returned as 500 errors
- Webhook processing failures are logged but acknowledged to prevent retries

## Security Considerations

- Ensure `WEB_HOOK_URL` is publicly accessible for Model API callbacks
- Consider adding authentication headers for webhook security
- Redis credentials should be kept secure and not logged