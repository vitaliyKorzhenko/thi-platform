import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Project } from './Project';
import { LootBoxContent } from './LootBoxContent';

@Entity('lootbox_definitions')
export class LootBoxDefinition {
  @PrimaryGeneratedColumn()
  lootbox_id!: number;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'varchar', length: 100 })
  trigger_event!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Relations
  @ManyToOne(() => Project, project => project.lootboxes)
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @OneToMany(() => LootBoxContent, content => content.lootbox)
  contents!: LootBoxContent[];
}

