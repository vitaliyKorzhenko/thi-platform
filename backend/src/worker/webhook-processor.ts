import { Job } from 'bull';
import { AppDataSource } from '../database/config';
import { ProjectMembership, ViolationMatrix } from '../database/entities';
import { CaseService } from '../services/CaseService';
import { AEEngine } from '../engines';
import { WebhookEvent, ViolationDetectedPayload, ClientChurnedPayload } from '../types';

/**
 * Webhook Event Processor
 * 
 * Processes webhook events asynchronously
 * As specified in Section 3.1 (Event-Driven Architecture)
 */

const caseService = new CaseService();
const aeEngine = new AEEngine();

export async function processWebhookEvent(job: Job<WebhookEvent>): Promise<void> {
  const event = job.data;
  
  console.log(`[Worker] Processing event: ${event.event_type}`);

  try {
    // Route to appropriate handler based on event type
    switch (event.event_type) {
      case 'ai.violation.detected':
        await handleViolationDetected(event);
        break;
      
      case 'crm.client.churned':
        await handleClientChurned(event);
        break;
      
      case 'achievement.10_ideal_lessons':
        await handleAchievement(event, '10_Ideal_Lessons');
        break;
      
      case 'achievement.nps_10_received':
        await handleAchievement(event, 'NPS_10_Received');
        break;
      
      default:
        console.warn(`[Worker] Unknown event type: ${event.event_type}`);
    }

    console.log(`[Worker] Event processed successfully: ${event.event_type}`);
  } catch (error) {
    console.error(`[Worker] Error processing event ${event.event_type}:`, error);
    throw error; // Will trigger retry
  }
}

/**
 * Handle AI Violation Detection
 * Creates a PENDING (Yellow) case
 */
async function handleViolationDetected(event: WebhookEvent): Promise<void> {
  const payload = event.payload as ViolationDetectedPayload;

  // Find the membership
  const membership = await AppDataSource.getRepository(ProjectMembership).findOne({
    where: {
      external_specialist_id: event.external_specialist_id
    }
  });

  if (!membership) {
    throw new Error(`Specialist not found: ${event.external_specialist_id}`);
  }

  // Find the violation definition
  const violation = await AppDataSource.getRepository(ViolationMatrix).findOne({
    where: {
      violation_code: payload.violation_code,
      project_id: membership.project_id
    }
  });

  if (!violation) {
    throw new Error(`Violation not found: ${payload.violation_code}`);
  }

  // Create PENDING case
  await caseService.createPendingCase({
    membershipId: membership.membership_id,
    projectId: membership.project_id,
    violationId: violation.violation_id,
    evidence: {
      lesson_id: payload.lesson_id,
      timestamp: payload.evidence_timestamp,
      text: payload.evidence_text
    }
  });

  console.log(`[Worker] Created PENDING case for membership ${membership.membership_id}`);
}

/**
 * Handle Client Churn
 * Creates a CRITICAL case immediately (bypasses PENDING)
 */
async function handleClientChurned(event: WebhookEvent): Promise<void> {
  const payload = event.payload as ClientChurnedPayload;

  const membership = await AppDataSource.getRepository(ProjectMembership).findOne({
    where: {
      external_specialist_id: event.external_specialist_id
    }
  });

  if (!membership) {
    throw new Error(`Specialist not found: ${event.external_specialist_id}`);
  }

  // Find "CLIENT_CHURN" violation (should be CRITICAL severity)
  const violation = await AppDataSource.getRepository(ViolationMatrix).findOne({
    where: {
      violation_code: 'CLIENT_CHURN',
      project_id: membership.project_id
    }
  });

  if (!violation) {
    throw new Error('CLIENT_CHURN violation not configured');
  }

  // Create PENDING case first
  const pendingCase = await caseService.createPendingCase({
    membershipId: membership.membership_id,
    projectId: membership.project_id,
    violationId: violation.violation_id,
    evidence: {
      client_id: payload.client_id,
      reason: payload.reason
    }
  });

  // Immediately verify it (auto-approve CRITICAL cases)
  await caseService.verifyCase({
    caseId: pendingCase.case_id,
    actorMembershipId: membership.membership_id, // System actor
  });

  console.log(`[Worker] Created and verified CRITICAL case for client churn`);
}

/**
 * Handle Achievement Events
 * Issues loot boxes
 */
async function handleAchievement(event: WebhookEvent, triggerEvent: string): Promise<void> {
  const membership = await AppDataSource.getRepository(ProjectMembership).findOne({
    where: {
      external_specialist_id: event.external_specialist_id
    }
  });

  if (!membership) {
    throw new Error(`Specialist not found: ${event.external_specialist_id}`);
  }

  // Issue loot box
  const lootbox = await aeEngine.issueLootBox(
    membership.membership_id,
    membership.project_id,
    triggerEvent
  );

  if (lootbox) {
    console.log(`[Worker] Issued loot box "${lootbox.lootboxName}" to membership ${membership.membership_id}`);
    
    // TODO: Send WebSocket notification to user
    // notificationQueue.add('lootbox-issued', { membershipId: membership.membership_id, lootbox });
  }
}

