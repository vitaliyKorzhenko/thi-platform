import { AppDataSource } from '../database/config';
import { Case, CaseHistory, ViolationMatrix } from '../database/entities';
import { CaseStatus, CaseAction, Severity } from '../types';
import { THIEngine } from '../engines';

/**
 * Case Service - Manages Cases Lifecycle
 * 
 * Implements case verification, resolution, and rejection workflows
 * as described in specification Section 3.2 and Section 4.2
 */

export class CaseService {
  private caseRepo = AppDataSource.getRepository(Case);
  private historyRepo = AppDataSource.getRepository(CaseHistory);
  private violationRepo = AppDataSource.getRepository(ViolationMatrix);
  private thiEngine = new THIEngine();

  /**
   * Create a new PENDING case (Yellow)
   * Typically triggered by AI webhook
   */
  async createPendingCase(data: {
    membershipId: number;
    projectId: number;
    violationId: number;
    evidence?: any;
  }): Promise<Case> {
    
    // Get violation definition
    const violation = await this.violationRepo.findOne({
      where: { violation_id: data.violationId }
    });

    if (!violation) {
      throw new Error('Violation not found');
    }

    // Create the case
    const newCase = await this.caseRepo.save({
      project_id: data.projectId,
      membership_id: data.membershipId,
      violation_id: data.violationId,
      status: CaseStatus.PENDING,
      current_severity: violation.default_severity,
      current_penalty_score: violation.default_penalty_score,
      evidence: data.evidence
    });

    // Add to history
    await this.historyRepo.save({
      case_id: newCase.case_id,
      membership_id: data.membershipId,
      violation_id: data.violationId,
      project_id: data.projectId,
      action: CaseAction.CREATED_PENDING,
      actor_membership_id: null, // AI system
      metadata: data.evidence
    });

    return newCase;
  }

  /**
   * Verify a PENDING case -> make it ACTIVE (Red)
   * 
   * This implements Algorithm 2.1.2 (Repeat Rule with Escalation)
   */
  async verifyCase(data: {
    caseId: number;
    actorMembershipId: number;
    deadlineForFix?: Date;
  }): Promise<Case> {
    
    const case_ = await this.caseRepo.findOne({
      where: { case_id: data.caseId },
      relations: ['violation']
    });

    if (!case_) {
      throw new Error('Case not found');
    }

    if (case_.status !== CaseStatus.PENDING) {
      throw new Error('Case is not in PENDING status');
    }

    // Check for escalation (Repeat Rule)
    const escalationResult = await this.thiEngine.checkAndApplyEscalation(
      case_.membership_id,
      case_.violation_id,
      case_.project_id,
      case_.violation
    );

    if (escalationResult.escalated) {
      case_.current_severity = escalationResult.newSeverity!;
      case_.current_penalty_score = escalationResult.newPenalty!;
    }

    // Update case to ACTIVE (Red)
    case_.status = CaseStatus.ACTIVE;
    case_.deadline_for_fix = data.deadlineForFix;
    
    await this.caseRepo.save(case_);

    // Add to history
    await this.historyRepo.save({
      case_id: case_.case_id,
      membership_id: case_.membership_id,
      violation_id: case_.violation_id,
      project_id: case_.project_id,
      action: CaseAction.VERIFIED_ACTIVE,
      actor_membership_id: data.actorMembershipId,
      metadata: { escalated: escalationResult.escalated }
    });

    // Recalculate THI (case is now active and applies penalty)
    await this.thiEngine.calculateTHI(case_.membership_id);

    return case_;
  }

  /**
   * Resolve a case (Green)
   * Specialist fixed the issue
   */
  async resolveCase(data: {
    caseId: number;
    actorMembershipId: number;
  }): Promise<void> {
    
    const case_ = await this.caseRepo.findOne({
      where: { case_id: data.caseId }
    });

    if (!case_) {
      throw new Error('Case not found');
    }

    // Add to history (BEFORE deleting the case)
    await this.historyRepo.save({
      case_id: case_.case_id,
      membership_id: case_.membership_id,
      violation_id: case_.violation_id,
      project_id: case_.project_id,
      action: CaseAction.RESOLVED_GREEN,
      actor_membership_id: data.actorMembershipId
    });

    // Delete the case from active cases
    await this.caseRepo.delete({ case_id: data.caseId });

    // Recalculate THI (penalty removed)
    await this.thiEngine.calculateTHI(case_.membership_id);
  }

  /**
   * Reject a PENDING case (Blue)
   * Curator/Mentor determined it's not a real violation
   */
  async rejectCase(data: {
    caseId: number;
    actorMembershipId: number;
    reason?: string;
  }): Promise<void> {
    
    const case_ = await this.caseRepo.findOne({
      where: { case_id: data.caseId }
    });

    if (!case_) {
      throw new Error('Case not found');
    }

    if (case_.status !== CaseStatus.PENDING) {
      throw new Error('Only PENDING cases can be rejected');
    }

    // Add to history
    await this.historyRepo.save({
      case_id: case_.case_id,
      membership_id: case_.membership_id,
      violation_id: case_.violation_id,
      project_id: case_.project_id,
      action: CaseAction.REJECTED_BLUE,
      actor_membership_id: data.actorMembershipId,
      metadata: { reason: data.reason }
    });

    // Delete the case
    await this.caseRepo.delete({ case_id: data.caseId });
  }

  /**
   * Get cases queue for Curator/Mentor
   */
  async getCasesQueue(filters: {
    projectId: number;
    status?: CaseStatus;
    pillar?: string;
  }) {
    const queryBuilder = this.caseRepo
      .createQueryBuilder('case')
      .leftJoinAndSelect('case.violation', 'violation')
      .leftJoinAndSelect('case.membership', 'membership')
      .leftJoinAndSelect('membership.user', 'user')
      .where('case.project_id = :projectId', { projectId: filters.projectId });

    if (filters.status) {
      queryBuilder.andWhere('case.status = :status', { status: filters.status });
    }

    if (filters.pillar) {
      queryBuilder.andWhere('violation.pillar = :pillar', { pillar: filters.pillar });
    }

    return await queryBuilder
      .orderBy('case.created_at', 'ASC')
      .getMany();
  }
}

