import 'reflect-metadata';
import dotenv from 'dotenv';
import { AppDataSource } from '../database/config';
import { GradeEngine } from '../engines';

dotenv.config();

/**
 * Grade Engine Daily Job
 * 
 * Runs daily batch processing for grade calculations
 * As specified in Section 2.3
 * 
 * Usage: ts-node src/jobs/grade-engine.ts [projectId]
 */

async function runGradeEngineJob() {
  console.log('[GradeJob] Starting...');

  // Initialize database
  await AppDataSource.initialize();
  console.log('[GradeJob] Database connected');

  const gradeEngine = new GradeEngine();
  
  // Optional: Pass project ID from command line
  const projectId = process.argv[2] ? parseInt(process.argv[2]) : undefined;

  if (projectId) {
    console.log(`[GradeJob] Running for project ${projectId}`);
  } else {
    console.log('[GradeJob] Running for all projects');
  }

  try {
    await gradeEngine.runDailyGradeEngine(projectId);
    console.log('[GradeJob] Completed successfully');
  } catch (error) {
    console.error('[GradeJob] Error:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
  }
}

runGradeEngineJob()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));

