import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Language } from './Language';

@Entity('translations')
@Index(['entity_type', 'entity_id', 'language_code', 'field_name'], { unique: true })
export class Translation {
  @PrimaryGeneratedColumn()
  translation_id!: number;

  @Column({ type: 'varchar', length: 100 })
  entity_type!: string;

  @Column({ type: 'int' })
  entity_id!: number;

  @Column({ type: 'varchar', length: 10 })
  language_code!: string;

  @Column({ type: 'varchar', length: 100 })
  field_name!: string;

  @Column({ type: 'text' })
  value!: string;

  // Relations
  @ManyToOne(() => Language, language => language.translations)
  @JoinColumn({ name: 'language_code' })
  language!: Language;
}

