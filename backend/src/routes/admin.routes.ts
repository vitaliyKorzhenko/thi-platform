import { Router } from 'express';
import { AppDataSource } from '../database/config';
import { 
  ViolationMatrix, 
  ArtifactDefinition, 
  LootBoxDefinition,
  LootBoxContent 
} from '../database/entities';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../types';
import { TranslationService } from '../services/TranslationService';

const router = Router();
const translationService = new TranslationService();

/**
 * Violation Matrix Management
 * As specified in Section 4.4 (Interface 1)
 */

// GET all violations
router.get('/violations', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;

  const violationRepo = AppDataSource.getRepository(ViolationMatrix);
  const violations = await violationRepo.find({
    where: { project_id: projectId }
  });

  res.json({
    success: true,
    data: violations
  });
});

// POST create violation
router.post('/violations', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;

  const violationRepo = AppDataSource.getRepository(ViolationMatrix);
  const violation = await violationRepo.save({
    project_id: projectId,
    ...req.body
  });

  res.status(201).json({
    success: true,
    data: violation
  });
});

// PUT update violation
router.put('/violations/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;
  const violationId = parseInt(req.params.id);

  const violationRepo = AppDataSource.getRepository(ViolationMatrix);
  await violationRepo.update(
    { violation_id: violationId, project_id: projectId },
    req.body
  );

  res.json({
    success: true,
    message: 'Violation updated'
  });
});

// DELETE violation
router.delete('/violations/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;
  const violationId = parseInt(req.params.id);

  const violationRepo = AppDataSource.getRepository(ViolationMatrix);
  await violationRepo.delete({
    violation_id: violationId,
    project_id: projectId
  });

  res.json({
    success: true,
    message: 'Violation deleted'
  });
});

/**
 * Artifact Management
 * As specified in Section 4.4 (Interface 2)
 */

// GET all artifacts
router.get('/artifacts', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;

  const artifactRepo = AppDataSource.getRepository(ArtifactDefinition);
  const artifacts = await artifactRepo.find({
    where: { project_id: projectId }
  });

  res.json({
    success: true,
    data: artifacts
  });
});

// POST create artifact
router.post('/artifacts', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;

  const artifactRepo = AppDataSource.getRepository(ArtifactDefinition);
  const artifact = await artifactRepo.save({
    project_id: projectId,
    ...req.body
  });

  res.status(201).json({
    success: true,
    data: artifact
  });
});

/**
 * Loot Box Management
 * As specified in Section 4.4 (Interface 2)
 */

// GET all loot boxes
router.get('/lootboxes', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;

  const lootboxRepo = AppDataSource.getRepository(LootBoxDefinition);
  const lootboxes = await lootboxRepo.find({
    where: { project_id: projectId },
    relations: ['contents', 'contents.artifact']
  });

  res.json({
    success: true,
    data: lootboxes
  });
});

// POST create loot box
router.post('/lootboxes', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { projectId } = req.auth!;

  const lootboxRepo = AppDataSource.getRepository(LootBoxDefinition);
  const lootbox = await lootboxRepo.save({
    project_id: projectId,
    ...req.body
  });

  res.status(201).json({
    success: true,
    data: lootbox
  });
});

// POST add content to loot box
router.post('/lootboxes/:id/contents', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const lootboxId = parseInt(req.params.id);
  const { artifact_id, rarity_weight } = req.body;

  const contentRepo = AppDataSource.getRepository(LootBoxContent);
  const content = await contentRepo.save({
    lootbox_id: lootboxId,
    artifact_id,
    rarity_weight
  });

  res.status(201).json({
    success: true,
    data: content
  });
});

// DELETE loot box content
router.delete('/lootboxes/:lootboxId/contents/:contentId', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const contentId = parseInt(req.params.contentId);

  const contentRepo = AppDataSource.getRepository(LootBoxContent);
  await contentRepo.delete({ lootbox_content_id: contentId });

  res.json({
    success: true,
    message: 'Loot box content deleted'
  });
});

/**
 * Translation Management
 * As specified in Section 1.4
 */

// POST set translation
router.post('/translations', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  const { entity_type, entity_id, field_name, language_code, value } = req.body;

  await translationService.setTranslation(
    entity_type,
    entity_id,
    field_name,
    language_code,
    value
  );

  res.json({
    success: true,
    message: 'Translation saved'
  });
});

export default router;

