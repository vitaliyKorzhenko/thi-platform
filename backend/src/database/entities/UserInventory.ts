import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ProjectMembership } from './ProjectMembership';
import { ArtifactDefinition } from './ArtifactDefinition';
import { Rarity, MasteryLevel } from '../../types';

@Entity('user_inventory')
export class UserInventory {
  @PrimaryGeneratedColumn()
  inventory_id!: number;

  @Column({ type: 'int' })
  membership_id!: number;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'int' })
  artifact_id!: number;

  @Column({ type: 'enum', enum: Rarity })
  generated_rarity!: Rarity;

  @Column({ type: 'enum', enum: MasteryLevel })
  generated_mastery!: MasteryLevel;

  @CreateDateColumn()
  received_at!: Date;

  @Column({ type: 'uuid', unique: true })
  credential_uuid!: string;

  // Relations
  @ManyToOne(() => ProjectMembership, membership => membership.inventory)
  @JoinColumn({ name: 'membership_id' })
  membership!: ProjectMembership;

  @ManyToOne(() => ArtifactDefinition, artifact => artifact.inventory_items)
  @JoinColumn({ name: 'artifact_id' })
  artifact!: ArtifactDefinition;
}

