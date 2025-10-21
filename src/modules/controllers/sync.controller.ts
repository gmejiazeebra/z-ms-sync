import { Controller, Param, Logger } from '@nestjs/common';
import { MessagePattern, RpcException } from '@nestjs/microservices';
import { SyncActions } from 'src/common/constants';
import { SyncService } from '../services/sync.service';

@Controller('sync')
export class SyncController {
  private readonly logger = new Logger(SyncController.name);

  constructor(private readonly syncService: SyncService) {}

  @MessagePattern(SyncActions.SYNC_ONE)
  async syncTarget(@Param('id') id: string) {
    try {
      this.logger.debug('SYNC_ONE called');
      return await this.syncService.syncTarget(id);
    } catch (error: any) {
      this.logger.error('Error SYNC_ONE', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: 'Error SYNC_ONE', type: 'SERVER_ERROR' });
    }
  }

  @MessagePattern(SyncActions.SYNC_ALL)
  async syncAll() {
    try {
      this.logger.debug('SYNC_ALL called');
      return await this.syncService.syncAll();
    } catch (error: any) {
      this.logger.error('Error SYNC_ALL', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: 'Error SYNC_ALL', type: 'SERVER_ERROR' });
    }
  }
}