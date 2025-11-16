import { Entity, PrimaryColumn, Column, OneToMany } from 'typeorm';
import { Translation } from './Translation';

@Entity('languages')
export class Language {
  @PrimaryColumn({ type: 'varchar', length: 10 })
  language_code!: string;

  @Column({ type: 'varchar', length: 100 })
  display_name!: string;

  // Relations
  @OneToMany(() => Translation, translation => translation.language)
  translations!: Translation[];
}

