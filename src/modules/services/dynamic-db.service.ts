import { Injectable, Logger } from '@nestjs/common';
import { DataSource, DataSourceOptions } from 'typeorm';

@Injectable()
export class DynamicDbService {
  private readonly cache = new Map<string, DataSource>();
  private readonly logger = new Logger(DynamicDbService.name);

  async getDataSource(key: string, opts: DataSourceOptions): Promise<DataSource> {
    if (this.cache.has(key)) {
      const ds = this.cache.get(key)!;
      if (!ds.isInitialized) {
        try {
          await ds.initialize();
        } catch (err) {
          this.logger.error(`Error initializing cached DataSource ${key}: ${err?.message || err}`);
          try { await ds.destroy(); } catch (_) {}
          this.cache.delete(key);
          throw err;
        }
      }
      return ds;
    }

    const ds = new DataSource({ ...opts, synchronize: false, logging: false });
    try {
      await ds.initialize();
    } catch (err) {
      this.logger.error(`Error initializing DataSource ${key}: ${err?.message || err}`);
      try { await ds.destroy(); } catch (e) { /* ignore */ }
      throw err;
    }
    this.cache.set(key, ds);
    this.logger.log(`Initialized DataSource for ${key}`);
    return ds;
  }

  async close(key: string) {
    const ds = this.cache.get(key);
    if (ds) {
      try { await ds.destroy(); } catch (e) { this.logger.warn(`Error destroying DataSource ${key}: ${e?.message || e}`); }
      this.cache.delete(key);
      this.logger.log(`Closed DataSource for ${key}`);
    }
  }

  async onModuleDestroy() {
    for (const [key, ds] of this.cache) {
      try { await ds.destroy(); } catch (_) {}
      this.logger.log(`Closed DataSource for ${key} on shutdown`);
    }
    this.cache.clear();
  }
}