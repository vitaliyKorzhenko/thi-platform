import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { CaseService } from '../services/CaseService';
import { UserRole, CaseStatus, Pillar } from '../types';

const router = Router();
const caseService = new CaseService();

/**
 * GET /api/v1/management/queue
 * 
 * Get cases queue for Curator/Mentor
 * As specified in Section 3.2 (Table 7)
 */
router.get('/queue', authenticate, authorize(UserRole.CURATOR, UserRole.MENTOR), async (req, res) => {
  const { projectId, role } = req.auth!;
  const { status, pillar } = req.query;

  // Mentors can only see Clinical pillar
  let effectivePillar = pillar as string | undefined;
  if (role === UserRole.MENTOR && !pillar) {
    effectivePillar = Pillar.CLINICAL;
  } else if (role === UserRole.CURATOR && pillar) {
    // Curators see Communication and Admin
    if (pillar === Pillar.CLINICAL) {
      return res.status(403).json({
        success: false,
        error: 'Curators cannot access Clinical pillar cases'
      });
    }
  }

  try {
    const cases = await caseService.getCasesQueue({
      projectId,
      status: status as CaseStatus | undefined,
      pillar: effectivePillar
    });

    res.json({
      success: true,
      data: cases.map(c => ({
        case_id: c.case_id,
        specialist_name: c.membership?.user?.full_name,
        violation_code: c.violation.violation_code,
        violation_pillar: c.violation.pillar,
        severity: c.current_severity,
        status: c.status,
        created_at: c.created_at,
        deadline_for_fix: c.deadline_for_fix,
        evidence: c.evidence
      }))
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/v1/management/cases/:id/verify
 * 
 * Verify a PENDING case (Yellow -> Red)
 * As specified in Section 3.2 (Table 7) and Section 4.2
 */
router.post('/cases/:id/verify', authenticate, authorize(UserRole.CURATOR, UserRole.MENTOR), async (req, res) => {
  const { membershipId } = req.auth!;
  const caseId = parseInt(req.params.id);
  const { deadline_for_fix } = req.body;

  try {
    const verifiedCase = await caseService.verifyCase({
      caseId,
      actorMembershipId: membershipId,
      deadlineForFix: deadline_for_fix ? new Date(deadline_for_fix) : undefined
    });

    res.json({
      success: true,
      message: 'Case verified successfully',
      data: {
        case_id: verifiedCase.case_id,
        status: verifiedCase.status,
        current_penalty: verifiedCase.current_penalty_score
      }
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/v1/management/cases/:id/resolve
 * 
 * Resolve an ACTIVE case (Red -> Green)
 * As specified in Section 3.2 (Table 7)
 */
router.post('/cases/:id/resolve', authenticate, authorize(UserRole.CURATOR, UserRole.MENTOR), async (req, res) => {
  const { membershipId } = req.auth!;
  const caseId = parseInt(req.params.id);

  try {
    await caseService.resolveCase({
      caseId,
      actorMembershipId: membershipId
    });

    res.json({
      success: true,
      message: 'Case resolved successfully'
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/v1/management/cases/:id/reject
 * 
 * Reject a PENDING case (Yellow -> Blue)
 * As specified in Section 3.2 (Table 7)
 */
router.post('/cases/:id/reject', authenticate, authorize(UserRole.CURATOR, UserRole.MENTOR), async (req, res) => {
  const { membershipId } = req.auth!;
  const caseId = parseInt(req.params.id);
  const { reason } = req.body;

  try {
    await caseService.rejectCase({
      caseId,
      actorMembershipId: membershipId,
      reason
    });

    res.json({
      success: true,
      message: 'Case rejected successfully'
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

export default router;

