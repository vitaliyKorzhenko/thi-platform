import { AppDataSource } from '../database/config';
import { Translation, Project } from '../database/entities';

/**
 * Translation Service
 * 
 * Implements i18n with fallback logic as described in Section 1.4
 */

export class TranslationService {
  private translationRepo = AppDataSource.getRepository(Translation);
  private projectRepo = AppDataSource.getRepository(Project);

  /**
   * Get translation with fallback to default language
   */
  async getTranslation(
    entityType: string,
    entityId: number,
    fieldName: string,
    requestedLanguage: string,
    projectId: number
  ): Promise<string | null> {
    
    // 1. Try to get translation in requested language
    let translation = await this.translationRepo.findOne({
      where: {
        entity_type: entityType,
        entity_id: entityId,
        field_name: fieldName,
        language_code: requestedLanguage
      }
    });

    if (translation) {
      return translation.value;
    }

    // 2. Fallback: Get project's default language
    const project = await this.projectRepo.findOne({
      where: { project_id: projectId }
    });

    if (!project) {
      return null;
    }

    // 3. Try again with default language
    translation = await this.translationRepo.findOne({
      where: {
        entity_type: entityType,
        entity_id: entityId,
        field_name: fieldName,
        language_code: project.default_language_code
      }
    });

    return translation?.value || null;
  }

  /**
   * Get all translations for an entity
   */
  async getEntityTranslations(
    entityType: string,
    entityId: number,
    languageCode: string,
    projectId: number
  ): Promise<Record<string, string>> {
    
    const translations = await this.translationRepo.find({
      where: {
        entity_type: entityType,
        entity_id: entityId,
        language_code: languageCode
      }
    });

    const result: Record<string, string> = {};
    
    for (const t of translations) {
      result[t.field_name] = t.value;
    }

    // Fallback for missing fields
    if (Object.keys(result).length === 0) {
      const project = await this.projectRepo.findOne({
        where: { project_id: projectId }
      });

      if (project) {
        const defaultTranslations = await this.translationRepo.find({
          where: {
            entity_type: entityType,
            entity_id: entityId,
            language_code: project.default_language_code
          }
        });

        for (const t of defaultTranslations) {
          result[t.field_name] = t.value;
        }
      }
    }

    return result;
  }

  /**
   * Set translation
   */
  async setTranslation(
    entityType: string,
    entityId: number,
    fieldName: string,
    languageCode: string,
    value: string
  ): Promise<void> {
    
    await this.translationRepo.upsert(
      {
        entity_type: entityType,
        entity_id: entityId,
        field_name: fieldName,
        language_code: languageCode,
        value: value
      },
      ['entity_type', 'entity_id', 'field_name', 'language_code']
    );
  }
}

