import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { LootBoxDefinition } from './LootBoxDefinition';
import { ArtifactDefinition } from './ArtifactDefinition';

@Entity('lootbox_contents')
export class LootBoxContent {
  @PrimaryGeneratedColumn()
  lootbox_content_id!: number;

  @Column({ type: 'int' })
  lootbox_id!: number;

  @Column({ type: 'int' })
  artifact_id!: number;

  @Column({ type: 'int' })
  rarity_weight!: number;

  // Relations
  @ManyToOne(() => LootBoxDefinition, lootbox => lootbox.contents)
  @JoinColumn({ name: 'lootbox_id' })
  lootbox!: LootBoxDefinition;

  @ManyToOne(() => ArtifactDefinition, artifact => artifact.lootbox_contents)
  @JoinColumn({ name: 'artifact_id' })
  artifact!: ArtifactDefinition;
}

