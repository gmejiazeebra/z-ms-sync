// src/config-sync/config-sync.controller.ts
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ConfigSyncService } from '../services/config-sync.service';
import { ConfigSyncActions } from '../../common/constants';

@Controller()
export class ConfigSyncController {
  constructor(private readonly service: ConfigSyncService) {}

  @MessagePattern(ConfigSyncActions.CONFIG_CREATE)
  async handleCreate(@Payload() payload: any) {
    return this.service.create(payload);
  }

  @MessagePattern(ConfigSyncActions.CONFIG_UPDATE)
  async handleUpdate(@Payload() payload: any) {
    const { id, ...rest } = payload;
    return this.service.update(id, rest);
  }

  @MessagePattern(ConfigSyncActions.CONFIG_FIND)
  async handleFind(@Payload() payload: any) {
    const { id, decrypt } = payload;
    return this.service.findOne(id, decrypt !== false); // por defecto desencripta
  }

  @MessagePattern(ConfigSyncActions.CONFIG_LIST)
  async handleList(@Payload() payload: any) {
    return this.service.list(payload || {});
  }

  @MessagePattern(ConfigSyncActions.CONFIG_DELETE)
  async handleDelete(@Payload() payload: any) {
    const { id } = payload;
    return this.service.remove(id);
  }
}
