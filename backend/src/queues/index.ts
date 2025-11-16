import Bull from 'bull';
import Redis from 'ioredis';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined
};

/**
 * Webhook Queue
 * 
 * Handles async processing of webhook events from external systems
 * As specified in Section 3.1 (Async Event Processing)
 */
export const webhookQueue = new Bull('webhook-events', {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    },
    removeOnComplete: true,
    removeOnFail: false
  }
});

/**
 * Notification Queue
 * 
 * Handles sending real-time notifications via WebSocket
 */
export const notificationQueue = new Bull('notifications', {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: 2,
    removeOnComplete: true
  }
});

/**
 * Reward Queue
 * 
 * Handles issuing loot boxes and artifacts
 */
export const rewardQueue = new Bull('rewards', {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000
    }
  }
});

