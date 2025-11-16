import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Project } from './Project';
import { UserInventory } from './UserInventory';
import { LootBoxContent } from './LootBoxContent';
import { ArtifactType, Rarity } from '../../types';

@Entity('artifact_definitions')
export class ArtifactDefinition {
  @PrimaryGeneratedColumn()
  artifact_id!: number;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'enum', enum: ArtifactType })
  type!: ArtifactType;

  @Column({ type: 'varchar', length: 100 })
  artifact_code!: string;

  @Column({ type: 'enum', enum: Rarity })
  default_rarity!: Rarity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Relations
  @ManyToOne(() => Project, project => project.artifacts)
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @OneToMany(() => UserInventory, inventory => inventory.artifact)
  inventory_items!: UserInventory[];

  @OneToMany(() => LootBoxContent, content => content.artifact)
  lootbox_contents!: LootBoxContent[];
}

