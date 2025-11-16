import { Router } from 'express';
import { AppDataSource } from '../database/config';
import { ProjectMembership, Case } from '../database/entities';
import { THIEngine, AEEngine } from '../engines';
import { authenticate } from '../middleware/auth';
import { CaseStatus } from '../types';

const router = Router();
const thiEngine = new THIEngine();
const aeEngine = new AEEngine();

/**
 * GET /api/v1/specialist/profile
 * 
 * Returns the specialist's dashboard data
 * As specified in Section 3.2 (Table 7)
 */
router.get('/profile', authenticate, async (req, res) => {
  const { membershipId } = req.auth!;

  const membershipRepo = AppDataSource.getRepository(ProjectMembership);
  const caseRepo = AppDataSource.getRepository(Case);

  // Get membership with user data
  const membership = await membershipRepo.findOne({
    where: { membership_id: membershipId },
    relations: ['user']
  });

  if (!membership) {
    return res.status(404).json({
      success: false,
      error: 'Membership not found'
    });
  }

  // Get active cases (Red)
  const activeCases = await caseRepo.find({
    where: {
      membership_id: membershipId,
      status: CaseStatus.ACTIVE
    },
    relations: ['violation']
  });

  // Get THI calculation
  const thiCalc = await thiEngine.calculateTHI(membershipId);

  res.json({
    success: true,
    data: {
      full_name: membership.user.full_name,
      current_thi_score: membership.current_thi_score,
      current_grade: membership.current_grade,
      is_exemplary_status: membership.is_exemplary_status,
      is_blocked_from_new_students: membership.is_blocked_from_new_students,
      active_cases: activeCases.map(c => ({
        case_id: c.case_id,
        violation_name: c.violation.violation_code, // TODO: Get from translations
        severity: c.current_severity,
        penalty: c.current_penalty_score,
        deadline: c.deadline_for_fix,
        // fix_instructions_url would come from translations
      })),
      thi_details: {
        total_penalty: thiCalc.totalPenalty,
        total_buffs: thiCalc.totalBuffs,
        active_cases_count: thiCalc.activeCases,
        active_buffs_count: thiCalc.activeBuffs
      }
    }
  });
});

/**
 * GET /api/v1/specialist/achievements
 * 
 * Returns the specialist's trophy room (inventory)
 * As specified in Section 3.2 (Table 7)
 */
router.get('/achievements', authenticate, async (req, res) => {
  const { membershipId, projectId } = req.auth!;

  const inventory = await aeEngine.getUserInventory(membershipId, projectId);

  // Group by type
  const badges = inventory.filter(item => item.artifact.type === 'Badge');
  const diplomas = inventory.filter(item => item.artifact.type === 'Diploma');

  res.json({
    success: true,
    data: {
      badges: badges.map(item => ({
        artifact_name: item.artifact.artifact_code,
        rarity: item.generated_rarity,
        mastery: item.generated_mastery,
        received_at: item.received_at
      })),
      diplomas: diplomas.map(item => ({
        artifact_name: item.artifact.artifact_code,
        rarity: item.generated_rarity,
        mastery: item.generated_mastery,
        received_at: item.received_at,
        credential_url: `/credentials/${item.credential_uuid}`
      }))
    }
  });
});

/**
 * POST /api/v1/specialist/lootbox/open
 * 
 * Open a loot box
 */
router.post('/lootbox/open', authenticate, async (req, res) => {
  const { membershipId, projectId } = req.auth!;
  const { lootboxId } = req.body;

  try {
    const result = await aeEngine.openLootBox(membershipId, projectId, lootboxId);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

export default router;

