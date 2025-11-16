import { Router } from 'express';
import crypto from 'crypto';
import { webhookQueue } from '../queues';

const router = Router();

/**
 * POST /api/v1/events
 * 
 * Webhook endpoint for external systems (AI, CRM)
 * As specified in Section 3.1
 * 
 * This endpoint:
 * 1. Verifies HMAC signature
 * 2. Accepts the payload (202)
 * 3. Queues it for async processing
 */
router.post('/events', async (req, res) => {
  // 1. Verify HMAC signature (Section 3.1)
  const signature = req.headers['x-hub-signature-256'] as string;
  
  if (!signature) {
    return res.status(401).json({
      success: false,
      error: 'Missing signature'
    });
  }

  const secret = process.env.WEBHOOK_SECRET || 'your-webhook-secret-key';
  const payload = JSON.stringify(req.body);
  
  const expectedSignature = 'sha256=' + crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  if (signature !== expectedSignature) {
    return res.status(403).json({
      success: false,
      error: 'Invalid signature'
    });
  }

  // 2. Add to queue for async processing
  try {
    await webhookQueue.add('process-webhook', req.body, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000
      }
    });

    // 3. Immediately return 202 Accepted
    res.status(202).json({
      success: true,
      message: 'Event accepted for processing'
    });
  } catch (error) {
    console.error('[Webhook] Error queuing event:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to queue event'
    });
  }
});

export default router;

