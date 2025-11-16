import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { ProjectMembership } from './ProjectMembership';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  user_id!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  full_name!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  password_hash?: string;

  @CreateDateColumn()
  created_at!: Date;

  // Relations
  @OneToMany(() => ProjectMembership, membership => membership.user)
  memberships!: ProjectMembership[];
}

