import { AppDataSource } from '../database/config';
import { 
  LootBoxDefinition, 
  LootBoxContent, 
  UserInventory, 
  ArtifactDefinition 
} from '../database/entities';
import { Rarity, MasteryLevel, LootBoxResult } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { THIEngine } from './THIEngine';

/**
 * AE Engine - Artifact Economy (Gamification)
 * 
 * Implements the algorithms from specification Section 2.2:
 * - Algorithm 1: Issue Loot Box
 * - Algorithm 2: Open Loot Box (Unboxing with RNG + THI-based mastery)
 */

export class AEEngine {
  private lootboxRepo = AppDataSource.getRepository(LootBoxDefinition);
  private contentRepo = AppDataSource.getRepository(LootBoxContent);
  private inventoryRepo = AppDataSource.getRepository(UserInventory);
  private artifactRepo = AppDataSource.getRepository(ArtifactDefinition);
  private thiEngine = new THIEngine();

  /**
   * Algorithm 1: Issue Loot Box to User
   * 
   * Triggered by external events (e.g., "NPS_10_Received", "10_Ideal_Lessons")
   */
  async issueLootBox(
    membershipId: number,
    projectId: number,
    triggerEvent: string
  ): Promise<{ lootboxId: number; lootboxName: string } | null> {
    
    // Find the lootbox definition for this trigger
    const lootbox = await this.lootboxRepo.findOne({
      where: {
        project_id: projectId,
        trigger_event: triggerEvent
      }
    });

    if (!lootbox) {
      console.log(`No lootbox found for event: ${triggerEvent}`);
      return null;
    }

    // In a full implementation, we'd create a "pending lootbox" record
    // For now, we return the lootbox info so it can be opened
    return {
      lootboxId: lootbox.lootbox_id,
      lootboxName: lootbox.name
    };
  }

  /**
   * Algorithm 2: Open Loot Box (Unboxing)
   * 
   * This is the key algorithm that combines:
   * - Part 1: RNG-based rarity determination (weighted random)
   * - Part 2: THI-based mastery level determination
   */
  async openLootBox(
    membershipId: number,
    projectId: number,
    lootboxId: number
  ): Promise<LootBoxResult> {
    
    // --- PART 1: DETERMINE RARITY (RNG) ---
    
    // 1. Get lootbox contents with weights
    const contents = await this.contentRepo.find({
      where: { lootbox_id: lootboxId },
      relations: ['artifact']
    });

    if (contents.length === 0) {
      throw new Error('Lootbox has no contents defined');
    }

    // 2. Calculate total weight
    const totalWeight = contents.reduce((sum, item) => sum + item.rarity_weight, 0);

    // 3. "Roll the dice"
    const randomRoll = Math.floor(Math.random() * totalWeight) + 1;

    // 4. Weighted random selection
    let currentWeight = 0;
    let selectedContent: LootBoxContent | null = null;

    // Sort by weight (rarest first) for proper weighted selection
    const sortedContents = [...contents].sort((a, b) => a.rarity_weight - b.rarity_weight);

    for (const item of sortedContents) {
      currentWeight += item.rarity_weight;
      if (randomRoll <= currentWeight) {
        selectedContent = item;
        break;
      }
    }

    if (!selectedContent) {
      selectedContent = sortedContents[sortedContents.length - 1]; // Fallback to most common
    }

    // --- PART 2: DETERMINE MASTERY LEVEL (SKILL/THI) ---

    // 5. Get user's 30-day average THI
    const avgTHI = await this.thiEngine.getAverageTHI(membershipId, 30);

    // 6. Assign mastery level based on THI thresholds
    let masteryLevel: MasteryLevel;
    if (avgTHI > 975) {
      masteryLevel = MasteryLevel.ETALON;
    } else if (avgTHI > 901) {
      masteryLevel = MasteryLevel.MASTER;
    } else if (avgTHI > 800) {
      masteryLevel = MasteryLevel.SPECIALIST;
    } else {
      masteryLevel = MasteryLevel.NONE; // "Battle-Scarred"
    }

    // --- PART 3: CREATE INVENTORY ITEM ---

    const artifact = selectedContent.artifact;
    const credentialUuid = uuidv4();

    const inventoryItem = await this.inventoryRepo.save({
      membership_id: membershipId,
      project_id: projectId,
      artifact_id: artifact.artifact_id,
      generated_rarity: artifact.default_rarity,
      generated_mastery: masteryLevel,
      credential_uuid: credentialUuid
    });

    // Return the result (this is the "Blue Gem" object)
    return {
      inventoryId: inventoryItem.inventory_id,
      artifactId: artifact.artifact_id,
      artifactName: artifact.artifact_code, // TODO: Get from translations
      artifactType: artifact.type,
      generatedRarity: artifact.default_rarity,
      generatedMastery: masteryLevel,
      credentialUuid: credentialUuid
    };
  }

  /**
   * Get user's inventory (Trophy Room)
   */
  async getUserInventory(membershipId: number, projectId: number) {
    return await this.inventoryRepo.find({
      where: {
        membership_id: membershipId,
        project_id: projectId
      },
      relations: ['artifact'],
      order: {
        received_at: 'DESC'
      }
    });
  }

  /**
   * Get artifact by credential UUID (for public verification page)
   */
  async getArtifactByUUID(credentialUuid: string) {
    return await this.inventoryRepo.findOne({
      where: { credential_uuid: credentialUuid },
      relations: ['artifact', 'membership', 'membership.user']
    });
  }
}

