import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigSyncEntity } from '../../common/entities/config-sync.entity';
import { ServersEntity } from '../../common/entities/servers.entity';
import { Repository, DataSource } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { DynamicDbService } from './dynamic-db.service';
import { EncryptionService } from './encryption.service';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    @InjectRepository(ConfigSyncEntity)
    private readonly configRepo: Repository<ConfigSyncEntity>,
    @InjectRepository(ServersEntity)
    private readonly serversRepo: Repository<ServersEntity>,
    private readonly dynamicDb: DynamicDbService,
    private readonly encryptionService: EncryptionService,
  ) {}

  async syncAll() {
    const targets = await this.configRepo.find({ where: { type: 'TARGET', state: 1 } });
    for (const target of targets) {
      try {
        await this.syncTarget(target.id);
      } catch (err) {
        this.logger.error(`Error syncing target ${target.id}: ${err?.message || err}`, err?.stack);
      }
    }
  }

  async syncTarget(targetId: string) {
    const target = await this.configRepo.findOne({ where: { id: targetId } });
    if (!target) throw new BadRequestException('Target config not found');
    if (!target.id_source) throw new BadRequestException('Target missing id_source');

    const source = await this.configRepo.findOne({ where: { id: target.id_source } });
    if (!source) throw new BadRequestException('Source config not found');

    source.password = this.encryptionService.decrypt(source.password);
    target.password = this.encryptionService.decrypt(target.password);

    const sourceTables = typeof source.table_list === 'string' ? JSON.parse(source.table_list) : source.table_list;
    const targetTables = typeof target.table_list === 'string' ? JSON.parse(target.table_list) : target.table_list;

    const sTables = sourceTables?.tables || [];
    const tTables = targetTables?.tables || [];

    const tMap = new Map<string, any>();
    for (const t of tTables) tMap.set(t.tableName, t);

    const getHostPort = async (cfg: ConfigSyncEntity, rolePrefix: 'SOURCE' | 'TARGET') => {
      const cfgJson = typeof cfg.config === 'string' ? JSON.parse(cfg.config || '{}') : (cfg.config || {});
      let host = cfgJson.host || process.env[`DB_HOST_${cfg.id_server}`] || process.env[`${rolePrefix}_DB_HOST`];
      let port = cfgJson.port || process.env[`DB_PORT_${cfg.id_server}`] || process.env[`${rolePrefix}_DB_PORT`];

      if (!host || !port) {
        const server = await this.serversRepo.findOne({ where: { id: cfg.id_server } });
        if (!server) {
          const missing = [];
          if (!host) missing.push('host');
          if (!port) missing.push('port');
          throw new BadRequestException(
            `Missing ${missing.join(', ')} for ${rolePrefix} (config id_server=${cfg.id_server}). Provide in config JSON, env vars, or in servers table`
          );
        }
        host ||= server.host;
        port ||= server.port;
      }

      return { host, port: Number(port) };
    };

    const sHostPort = await getHostPort(source, 'SOURCE');
    const tHostPort = await getHostPort(target, 'TARGET');

    this.logger.log(`Initializing source DataSource key=mysql:src:${source.id_server}:${source.db_name} host=${sHostPort.host} port=${sHostPort.port} db=${source.db_name} user=${source.user}`);
    this.logger.log(`Initializing target DataSource key=mysql:tgt:${target.id_server}:${target.db_name} host=${tHostPort.host} port=${tHostPort.port} db=${target.db_name} user=${target.user}`);

    let sourceDs: any;
    try {
      sourceDs = await this.dynamicDb.getDataSource(
        `mysql:src:${source.id_server}:${source.db_name}`,
        {
          type: 'mysql',
          driver: require('mysql2'),
          host: sHostPort.host,
          port: sHostPort.port,
          username: source.user,
          password: source.password,
          database: source.db_name,
          connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10000),
        } as any,
      );
    } catch (err) {
      this.logger.error(`Failed to initialize source DataSource for ${source.id_server} (${sHostPort.host}:${sHostPort.port}) - ${err?.message || err}`);
      throw err;
    }

    let targetDs: any;
    try {
      targetDs = await this.dynamicDb.getDataSource(
        `mysql:tgt:${target.id_server}:${target.db_name}`,
        {
          type: 'mysql',
          driver: require('mysql2'),
          host: tHostPort.host,
          port: tHostPort.port,
          username: target.user,
          password: target.password,
          database: target.db_name,
          connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10000),
        } as any,
      );
    } catch (err) {
      this.logger.error(`Failed to initialize target DataSource for ${target.id_server} (${tHostPort.host}:${tHostPort.port}) - ${err?.message || err}`);
      throw err;
    }

    for (const s of sTables) {
      const tableName: string = s.tableName;
      const columns: string[] = s.columns || [];
      if (!tableName || !columns.length) {
        this.logger.warn(`Skipping invalid table definition for source ${source.id}: ${JSON.stringify(s)}`);
        continue;
      }

      const tDef = tMap.get(tableName) ?? { tableName, columns };
      const targetTableName = tDef.tableName;
      const targetColumns = tDef.columns ?? columns;

      try {
        await this.syncTable(sourceDs, targetDs, tableName, targetTableName, columns, targetColumns);
      } catch (err) {
        this.logger.error(`Error syncing table ${tableName} -> ${targetTableName}: ${err?.message || err}`);
      }
    }
  }

  private async getPrimaryKey(ds: DataSource, dbName: string, tableName: string): Promise<string | null> {
    const rows = await ds.query(
      `SELECT COLUMN_NAME
       FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ?
         AND TABLE_NAME = ?
         AND CONSTRAINT_NAME = 'PRIMARY'
       ORDER BY ORDINAL_POSITION LIMIT 1`,
      [dbName, tableName],
    );
    return rows?.[0]?.COLUMN_NAME ?? null;
  }

  private async syncTable(
    sourceDs: DataSource,
    targetDs: DataSource,
    sourceTable: string,
    targetTable: string,
    sourceColumns: string[],
    targetColumns: string[],
  ) {
    const batchSize = Number(process.env.SYNC_BATCH_SIZE || 500);

    const cols = targetColumns.filter(c => sourceColumns.includes(c));
    if (!cols.length) {
      this.logger.warn(`No matching columns between source ${sourceTable} and target ${targetTable}`);
      return;
    }

    const pk = await this.getPrimaryKey(targetDs, targetDs.options.database as string, targetTable);
    const hasPK = !!pk && cols.includes(pk);

    const countRows = await sourceDs.query(`SELECT COUNT(1) as c FROM \`${sourceTable}\``);
    const total = Number(countRows?.[0]?.c ?? 0);
    this.logger.log(`Sync ${sourceTable} (${total}) -> ${targetTable}`);

    for (let offset = 0; offset < total; offset += batchSize) {
      const rows = await sourceDs.query(`SELECT ${cols.map(c => `\`${c}\``).join(', ')} FROM \`${sourceTable}\` ORDER BY \`${pk ?? cols[0]}\` ASC LIMIT ? OFFSET ?`, [batchSize, offset]);
      if (!rows || rows.length === 0) continue;

      const keys = cols;
      const placeholdersPerRow = `(${keys.map(() => '?').join(',')})`;
      const allPlaceholders = rows.map(() => placeholdersPerRow).join(',');
      const params: any[] = [];
      for (const r of rows) {
        for (const k of keys) {
          params.push(r[k] !== undefined ? r[k] : null);
        }
      }

      let sql: string;
      if (hasPK) {
        const updateList = keys.filter(k => k !== pk).map(k => `\`${k}\`=VALUES(\`${k}\`)`).join(',');
        sql = `INSERT INTO \`${targetTable}\` (${keys.map(k => `\`${k}\``).join(',')}) VALUES ${allPlaceholders} ON DUPLICATE KEY UPDATE ${updateList};`;
      } else {
        sql = `INSERT IGNORE INTO \`${targetTable}\` (${keys.map(k => `\`${k}\``).join(',')}) VALUES ${allPlaceholders};`;
      }

      const queryRunner = targetDs.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();
      try {
        await queryRunner.query(sql, params);
        await queryRunner.commitTransaction();
        this.logger.log(`Synced ${rows.length} rows to ${targetTable} (offset ${offset})`);
      } catch (err) {
        await queryRunner.rollbackTransaction();
        this.logger.error(`Error in batch for ${targetTable}: ${err?.message || err}`);
        throw err;
      } finally {
        await queryRunner.release();
      }
    }
  }
}