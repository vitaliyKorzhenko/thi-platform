import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Case } from './Case';
import { CaseAction } from '../../types';

@Entity('case_history')
export class CaseHistory {
  @PrimaryGeneratedColumn()
  history_id!: number;

  @Column({ type: 'int' })
  case_id!: number;

  @Column({ type: 'int' })
  membership_id!: number;

  @Column({ type: 'int' })
  violation_id!: number;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'enum', enum: CaseAction })
  action!: CaseAction;

  @Column({ type: 'int', nullable: true })
  actor_membership_id?: number;

  @CreateDateColumn()
  timestamp!: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;

  // Relations
  @ManyToOne(() => Case, case_ => case_.history)
  @JoinColumn({ name: 'case_id' })
  case!: Case;
}

