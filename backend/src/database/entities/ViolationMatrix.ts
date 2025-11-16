import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Project } from './Project';
import { Case } from './Case';
import { Pillar, Severity, EscalationRuleType, UserRole } from '../../types';

@Entity('violation_matrix')
export class ViolationMatrix {
  @PrimaryGeneratedColumn()
  violation_id!: number;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'varchar', length: 50 })
  violation_code!: string;

  @Column({ type: 'enum', enum: Pillar })
  pillar!: Pillar;

  @Column({ type: 'enum', enum: Severity })
  default_severity!: Severity;

  @Column({ type: 'int' })
  default_penalty_score!: number;

  @Column({ type: 'enum', enum: EscalationRuleType, default: EscalationRuleType.NONE })
  escalation_rule_type!: EscalationRuleType;

  @Column({ type: 'int', nullable: true })
  escalation_count?: number;

  @Column({ type: 'enum', enum: Severity, nullable: true })
  escalation_target_severity?: Severity;

  @Column({ type: 'enum', enum: UserRole })
  responsible_verifier_role!: UserRole;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Relations
  @ManyToOne(() => Project, project => project.violations)
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @OneToMany(() => Case, case_ => case_.violation)
  cases!: Case[];
}

