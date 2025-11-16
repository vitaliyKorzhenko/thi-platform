import { AppDataSource } from '../database/config';
import { ProjectMembership, Case, ActiveBuff, CaseHistory } from '../database/entities';
import { CaseStatus, CaseAction, Severity, THICalculation } from '../types';
import { LessThan } from 'typeorm';

/**
 * THI Engine - Health Index Calculation
 * 
 * Implements the algorithms from specification Section 2.1:
 * - Algorithm 1: Real-time THI calculation
 * - Algorithm 2: "Repeat Rule" (escalation logic)
 * - Algorithm 3: Health Boosts (temporary buffs)
 * - Algorithm 4: Exemplary Specialist status
 */

export class THIEngine {
  private membershipRepo = AppDataSource.getRepository(ProjectMembership);
  private caseRepo = AppDataSource.getRepository(Case);
  private buffRepo = AppDataSource.getRepository(ActiveBuff);
  private historyRepo = AppDataSource.getRepository(CaseHistory);

  /**
   * Algorithm 1: Calculate Current THI Score (Real-time)
   * 
   * Formula: THI = 1000 - SUM(active_case_penalties) + SUM(active_buffs)
   */
  async calculateTHI(membershipId: number): Promise<THICalculation> {
    // 1. Sum penalties from ACTIVE (Red) cases
    const activeCases = await this.caseRepo.find({
      where: {
        membership_id: membershipId,
        status: CaseStatus.ACTIVE
      }
    });

    const totalPenalty = activeCases.reduce(
      (sum, case_) => sum + case_.current_penalty_score,
      0
    );

    // 2. Sum active buffs (not expired)
    const now = new Date();
    const activeBuffs = await this.buffRepo.find({
      where: {
        membership_id: membershipId
      }
    });

    const totalBuffs = activeBuffs
      .filter(buff => new Date(buff.expiration_timestamp) > now)
      .reduce((sum, buff) => sum + buff.buff_value, 0);

    // 3. Calculate final THI score
    const thiScore = 1000 - totalPenalty + totalBuffs;

    // 4. Update cached value in membership
    await this.membershipRepo.update(
      { membership_id: membershipId },
      { current_thi_score: thiScore }
    );

    return {
      totalPenalty,
      totalBuffs,
      thiScore,
      activeCases: activeCases.length,
      activeBuffs: activeBuffs.length
    };
  }

  /**
   * Algorithm 2: "Repeat Rule" - Escalation Logic
   * 
   * Checks if this violation has occurred before in the last 180 days
   * and escalates severity if threshold is reached.
   */
  async checkAndApplyEscalation(
    membershipId: number,
    violationId: number,
    projectId: number,
    violationRule: any
  ): Promise<{ escalated: boolean; newSeverity?: Severity; newPenalty?: number }> {
    
    if (violationRule.escalation_rule_type !== 'Count') {
      return { escalated: false };
    }

    // Look for RESOLVED (Green) cases of the same violation in last 180 days
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);

    const recentViolations = await this.historyRepo.count({
      where: {
        membership_id: membershipId,
        violation_id: violationId,
        project_id: projectId,
        action: CaseAction.RESOLVED_GREEN,
        timestamp: LessThan(sixMonthsAgo)
      }
    });

    // Check if this is the nth occurrence (e.g., 3rd time)
    if (recentViolations >= (violationRule.escalation_count - 1)) {
      // ESCALATE!
      const newSeverity = violationRule.escalation_target_severity;
      const newPenalty = this.getSeverityPenalty(newSeverity);
      
      return {
        escalated: true,
        newSeverity,
        newPenalty
      };
    }

    return { escalated: false };
  }

  /**
   * Get penalty score for severity level
   */
  private getSeverityPenalty(severity: Severity): number {
    const penalties = {
      [Severity.LOW]: 25,
      [Severity.MEDIUM]: 75,
      [Severity.HIGH]: 150,
      [Severity.CRITICAL]: 300
    };
    return penalties[severity];
  }

  /**
   * Algorithm 3: Add Health Boost (Temporary Buff)
   * 
   * Adds a temporary buff that expires after N days
   */
  async addHealthBoost(
    membershipId: number,
    projectId: number,
    buffValue: number,
    reasonCode: string,
    durationDays: number = 14
  ): Promise<void> {
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + durationDays);

    await this.buffRepo.save({
      membership_id: membershipId,
      project_id: projectId,
      buff_type: 'HealthBoost' as any,
      buff_value: buffValue,
      reason_code: reasonCode,
      expiration_timestamp: expirationDate
    });

    // Recalculate THI
    await this.calculateTHI(membershipId);
  }

  /**
   * Cleanup expired buffs (should run as a cron job)
   */
  async cleanupExpiredBuffs(): Promise<number> {
    const result = await this.buffRepo
      .createQueryBuilder()
      .delete()
      .where('expiration_timestamp < :now', { now: new Date() })
      .execute();

    return result.affected || 0;
  }

  /**
   * Get average THI over a period (used by AE Engine and Grade Engine)
   */
  async getAverageTHI(membershipId: number, days: number): Promise<number> {
    // In a production system, you'd store daily THI snapshots in a separate table
    // For now, we'll use the current value
    // TODO: Implement daily THI snapshot table for historical tracking
    
    const membership = await this.membershipRepo.findOne({
      where: { membership_id: membershipId }
    });

    return membership?.current_thi_score || 0;
  }

  /**
   * Algorithm 4: Check Exemplary Specialist Status
   * 
   * Requirements:
   * - THI >= 950 for 90 consecutive days
   * - No HIGH or CRITICAL active cases
   */
  async checkExemplaryStatus(membershipId: number): Promise<boolean> {
    // Get current THI
    const membership = await this.membershipRepo.findOne({
      where: { membership_id: membershipId }
    });

    if (!membership || membership.current_thi_score < 950) {
      return false;
    }

    // Check for HIGH or CRITICAL active cases
    const severeCases = await this.caseRepo.count({
      where: {
        membership_id: membershipId,
        status: CaseStatus.ACTIVE,
        current_severity: Severity.HIGH || Severity.CRITICAL
      }
    });

    if (severeCases > 0) {
      return false;
    }

    // TODO: Implement 90-day streak check using daily snapshots
    // For now, simplified check
    return true;
  }
}

