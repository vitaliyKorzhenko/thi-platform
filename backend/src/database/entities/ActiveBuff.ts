import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ProjectMembership } from './ProjectMembership';
import { BuffType } from '../../types';

@Entity('active_buffs')
export class ActiveBuff {
  @PrimaryGeneratedColumn()
  buff_id!: number;

  @Column({ type: 'int' })
  membership_id!: number;

  @Column({ type: 'int' })
  project_id!: number;

  @Column({ type: 'enum', enum: BuffType })
  buff_type!: BuffType;

  @Column({ type: 'int' })
  buff_value!: number;

  @Column({ type: 'varchar', length: 100 })
  reason_code!: string;

  @CreateDateColumn()
  created_at!: Date;

  @Column({ type: 'timestamp' })
  expiration_timestamp!: Date;

  // Relations
  @ManyToOne(() => ProjectMembership, membership => membership.buffs)
  @JoinColumn({ name: 'membership_id' })
  membership!: ProjectMembership;
}

