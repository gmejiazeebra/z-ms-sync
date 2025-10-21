import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'config_sync' })
export class ConfigSyncEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: 'id_server', nullable: false })
  id_server: string;

  @Column({ name: 'id_source', nullable: true })
  id_source: string;

  @Column({ name: 'user', nullable: false })
  user: string;

  @Column({ name: 'password', nullable: false })
  password: string;

  @Column({ name: 'db_name', nullable: false })
  db_name: string;

  @Column({ name: 'table_list', type: 'json', nullable: true })
  table_list: Record<string, any>;

  @Column({ name: 'config', type: 'json', nullable: true })
  config: Record<string, any>;

  @Column({ name: 'created_at', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ name: 'updated_at', nullable: true })
  updatedAt: Date;

  @Column({ name: 'state', nullable: false, default: 1 })
  state: number;

  @Column({ name: 'type', nullable: true })
  type: string;

  constructor(model: any) {
    if (model) {
      Object.assign(this, model);
    }
  }
}
