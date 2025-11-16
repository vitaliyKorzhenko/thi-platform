import 'reflect-metadata';
import dotenv from 'dotenv';
import { AppDataSource } from '../database/config';
import { webhookQueue } from '../queues';
import { processWebhookEvent } from './webhook-processor';

dotenv.config();

/**
 * Worker Service
 * 
 * Async background worker for processing queued events
 * As specified in Section 3.1
 */

async function startWorker() {
  console.log('[Worker] Initializing...');

  // Initialize database
  await AppDataSource.initialize();
  console.log('[Worker] Database connected');

  // Register webhook processor
  webhookQueue.process('process-webhook', 5, async (job) => {
    return await processWebhookEvent(job);
  });

  console.log('[Worker] Webhook processor registered');

  // Error handling
  webhookQueue.on('failed', (job, err) => {
    console.error(`[Worker] Job ${job.id} failed:`, err);
  });

  webhookQueue.on('completed', (job) => {
    console.log(`[Worker] Job ${job.id} completed`);
  });

  console.log('[Worker] Ready to process events');
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('[Worker] SIGTERM received, closing...');
  await webhookQueue.close();
  await AppDataSource.destroy();
  process.exit(0);
});

startWorker().catch(error => {
  console.error('[Worker] Fatal error:', error);
  process.exit(1);
});

