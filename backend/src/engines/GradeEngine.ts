import { AppDataSource } from '../database/config';
import { ProjectMembership, Case } from '../database/entities';
import { Grade, Severity, CaseStatus } from '../types';
import { THIEngine } from './THIEngine';

/**
 * Grade Engine - Automated Career Progression
 * 
 * Implements the algorithms from specification Section 2.3:
 * - Batch job for daily grade calculation
 * - Exemplary status check
 * - Automatic "circuit breaker" (block from new students)
 * - Rule-based grade transitions
 * 
 * This runs as a DAILY BATCH JOB (not real-time)
 */

export class GradeEngine {
  private membershipRepo = AppDataSource.getRepository(ProjectMembership);
  private caseRepo = AppDataSource.getRepository(Case);
  private thiEngine = new THIEngine();

  /**
   * Main Daily Job - Process All Active Memberships
   */
  async runDailyGradeEngine(projectId?: number): Promise<void> {
    console.log('[GradeEngine] Starting daily grade calculation...');

    // Get all active memberships (optionally filtered by project)
    const query: any = { /* active memberships */ };
    if (projectId) {
      query.project_id = projectId;
    }

    const memberships = await this.membershipRepo.find({ where: query });

    console.log(`[GradeEngine] Processing ${memberships.length} memberships...`);

    for (const member of memberships) {
      try {
        await this.processMembership(member);
      } catch (error) {
        console.error(`[GradeEngine] Error processing membership ${member.membership_id}:`, error);
      }
    }

    console.log('[GradeEngine] Daily grade calculation completed.');
  }

  /**
   * Process Individual Membership
   */
  private async processMembership(member: ProjectMembership): Promise<void> {
    // 1. Collect aggregated data
    const avg30DayTHI = await this.thiEngine.getAverageTHI(member.membership_id, 30);
    const avg180DayTHI = await this.thiEngine.getAverageTHI(member.membership_id, 180);

    // 2. Check Exemplary Status (Algorithm 2.1.4)
    const isExemplary = await this.thiEngine.checkExemplaryStatus(member.membership_id);
    member.is_exemplary_status = isExemplary;

    // 3. Check for "Circuit Breaker" (Auto-block from new students)
    const hasCriticalCase = await this.caseRepo.count({
      where: {
        membership_id: member.membership_id,
        status: CaseStatus.ACTIVE,
        current_severity: Severity.CRITICAL
      }
    });

    if (avg30DayTHI < 800 || hasCriticalCase > 0) {
      member.is_blocked_from_new_students = true;
    } else {
      member.is_blocked_from_new_students = false;
    }

    // 4. GRADE TRANSITION LOGIC (Rule Engine)
    const newGrade = await this.calculateNewGrade(
      member.current_grade,
      avg30DayTHI,
      avg180DayTHI,
      member.membership_id
    );

    if (newGrade !== member.current_grade) {
      console.log(`[GradeEngine] Grade change for membership ${member.membership_id}: ${member.current_grade} -> ${newGrade}`);
      member.current_grade = newGrade;
      // TODO: Send notification event to queue
    }

    // Save changes
    await this.membershipRepo.save(member);
  }

  /**
   * Grade Transition Rules Engine
   * 
   * This is a parameterized rules engine. In a full implementation,
   * these rules would be loaded from the Admin UI (see Section 4.4).
   */
  private async calculateNewGrade(
    currentGrade: Grade,
    avg30DayTHI: number,
    avg180DayTHI: number,
    membershipId: number
  ): Promise<Grade> {
    
    // TODO: Load rules from database (ViolationMatrix or separate GradeRules table)
    
    // Example hardcoded rules (as per specification)
    
    // D -> C: Requires THI > 800 for 30 days
    if (currentGrade === Grade.D && avg30DayTHI > 800) {
      return Grade.C;
    }

    // C -> B: Requires THI > 901 for 180 days
    if (currentGrade === Grade.C && avg180DayTHI > 901) {
      return Grade.B;
    }

    // B -> A: Requires THI > 950 for 180 days + exemplary status
    if (currentGrade === Grade.B && avg180DayTHI > 950) {
      const isExemplary = await this.thiEngine.checkExemplaryStatus(membershipId);
      if (isExemplary) {
        return Grade.A;
      }
    }

    // Demotion rules (if THI drops significantly)
    if (avg30DayTHI < 700 && currentGrade !== Grade.D) {
      return Grade.D;
    }

    return currentGrade; // No change
  }

  /**
   * Manual Grade Update (for Admin UI)
   */
  async setGrade(membershipId: number, newGrade: Grade): Promise<void> {
    await this.membershipRepo.update(
      { membership_id: membershipId },
      { current_grade: newGrade }
    );
  }
}

