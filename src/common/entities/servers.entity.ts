import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'servers' })
export class ServersEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: 'code', nullable: true })
  code: string;

  @Column({ name: 'name', nullable: true })
  name: string;

  @Column({ name: 'host', nullable: false })
  host: string;

  @Column({ name: 'port', nullable: false })
  port: number;

  @Column({ name: 'engine', nullable: false })
  engine: string;  

  @Column({ name: 'created_at', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ name: 'updated_at', nullable: true })
  updatedAt: Date;

  @Column({ name: 'state', nullable: false, default: 1 })
  state: number;

  constructor(model: any) {
    if (model) {
      Object.assign(this, model);
    }
  }
}
