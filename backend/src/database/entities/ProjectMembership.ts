import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany, Index } from 'typeorm';
import { User } from './User';
import { Project } from './Project';
import { Case } from './Case';
import { ActiveBuff } from './ActiveBuff';
import { UserInventory } from './UserInventory';
import { UserRole, Grade } from '../../types';

@Entity('project_memberships')
@Index(['user_id', 'project_id'], { unique: true })
export class ProjectMembership {
  @PrimaryGeneratedColumn()
  membership_id!: number;

  @Column({ type: 'uuid' })
  user_id!: string;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'enum', enum: UserRole })
  role!: UserRole;

  @Column({ type: 'varchar', length: 255, nullable: true })
  external_specialist_id?: string;

  @Column({ type: 'enum', enum: Grade, default: Grade.D })
  current_grade!: Grade;

  @Column({ type: 'int', default: 1000 })
  current_thi_score!: number;

  @Column({ type: 'boolean', default: false })
  is_exemplary_status!: boolean;

  @Column({ type: 'boolean', default: false })
  is_blocked_from_new_students!: boolean;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Relations
  @ManyToOne(() => User, user => user.memberships)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Project, project => project.memberships)
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @OneToMany(() => Case, case_ => case_.membership)
  cases!: Case[];

  @OneToMany(() => ActiveBuff, buff => buff.membership)
  buffs!: ActiveBuff[];

  @OneToMany(() => UserInventory, inventory => inventory.membership)
  inventory!: UserInventory[];
}

