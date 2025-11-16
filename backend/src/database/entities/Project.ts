import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ProjectMembership } from './ProjectMembership';
import { ViolationMatrix } from './ViolationMatrix';
import { ArtifactDefinition } from './ArtifactDefinition';
import { LootBoxDefinition } from './LootBoxDefinition';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn()
  project_id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  external_id!: string;

  @Column({ type: 'varchar', length: 10, default: 'en-US' })
  default_language_code!: string;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Relations
  @OneToMany(() => ProjectMembership, membership => membership.project)
  memberships!: ProjectMembership[];

  @OneToMany(() => ViolationMatrix, violation => violation.project)
  violations!: ViolationMatrix[];

  @OneToMany(() => ArtifactDefinition, artifact => artifact.project)
  artifacts!: ArtifactDefinition[];

  @OneToMany(() => LootBoxDefinition, lootbox => lootbox.project)
  lootboxes!: LootBoxDefinition[];
}

