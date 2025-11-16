import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { ProjectMembership } from './ProjectMembership';
import { ViolationMatrix } from './ViolationMatrix';
import { CaseHistory } from './CaseHistory';
import { CaseStatus, Severity } from '../../types';

@Entity('cases')
export class Case {
  @PrimaryGeneratedColumn()
  case_id!: number;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'int' })
  membership_id!: number;

  @Column({ type: 'int' })
  violation_id!: number;

  @Column({ type: 'enum', enum: CaseStatus })
  status!: CaseStatus;

  @Column({ type: 'enum', enum: Severity })
  current_severity!: Severity;

  @Column({ type: 'int' })
  current_penalty_score!: number;

  @Column({ type: 'jsonb', nullable: true })
  evidence?: any;

  @Column({ type: 'timestamp', nullable: true })
  deadline_for_fix?: Date;

  @CreateDateColumn()
  created_at!: Date;

  // Relations
  @ManyToOne(() => ProjectMembership, membership => membership.cases)
  @JoinColumn({ name: 'membership_id' })
  membership!: ProjectMembership;

  @ManyToOne(() => ViolationMatrix, violation => violation.cases)
  @JoinColumn({ name: 'violation_id' })
  violation!: ViolationMatrix;

  @OneToMany(() => CaseHistory, history => history.case)
  history!: CaseHistory[];
}

