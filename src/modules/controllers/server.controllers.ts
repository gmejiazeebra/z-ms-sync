// src/modules/server/controllers/server.micro.controller.ts
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { ServerActions } from 'src/common/constants';
import { ServerService } from '../services/server.service';
import { ServerRegisterDto, CreateServerDto, UpdateServerDto } from '../dto/server.dto';

@Controller()
export class ServerController {
  private readonly logger = new Logger(ServerController.name);

  constructor(private readonly serverService: ServerService) {}

  @MessagePattern(ServerActions.SERVER_REGISTER)
  async register(@Payload() payload: ServerRegisterDto) {
    try {
      this.logger.debug(`SERVER_REGISTER payload: ${JSON.stringify(payload)}`);
      if (!payload || Object.keys(payload).length === 0) {
        throw new RpcException({ code: 400, message: 'Payload vacío', type: 'BAD_REQUEST' });
      }
      return await this.serverService.register(payload);
    } catch (error: any) {
      this.logger.error('Error SERVER_REGISTER', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: 'Error SERVER_REGISTER', type: 'SERVER_ERROR' });
    }
  }

  @MessagePattern(ServerActions.SERVER_CREATE)
  async create(@Payload() payload: CreateServerDto) {
    try {
      this.logger.debug(`SERVER_CREATE payload: ${JSON.stringify(payload)}`);
      return await this.serverService.create(payload);
    } catch (error: any) {
      this.logger.error('Error SERVER_CREATE', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: 'Error SERVER_CREATE', type: 'SERVER_ERROR' });
    }
  }

  @MessagePattern(ServerActions.SERVER_UPDATE)
  async update(@Payload() payload: { id: string; data: UpdateServerDto } | UpdateServerDto & { id?: string }) {
    try {
      this.logger.debug(`SERVER_UPDATE payload: ${JSON.stringify(payload)}`);
      const id = (payload as any).id ?? (payload as any).data?.id;
      const data = (payload as any).data ?? payload;
      if (!id) {
        throw new RpcException({ code: 400, message: 'id requerido para update', type: 'BAD_REQUEST' });
      }
      return await this.serverService.update(id, data);
    } catch (error: any) {
      this.logger.error('Error SERVER_UPDATE', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: 'Error SERVER_UPDATE', type: 'SERVER_ERROR' });
    }
  }

  @MessagePattern(ServerActions.SERVER_FIND)
  async findOne(@Payload() payload: { id: string; includeInactive?: boolean }) {
    try {
      this.logger.debug(`SERVER_FIND payload: ${JSON.stringify(payload)}`);
      const id = payload?.id;
      const includeInactive = !!payload?.includeInactive;
      if (!id) {
        throw new RpcException({ code: 400, message: 'id requerido para find', type: 'BAD_REQUEST' });
      }
      const found = await this.serverService.findOne(id, includeInactive);
      if (!found) {
        throw new RpcException({ code: 404, message: 'Servidor no encontrado', type: 'NOT_FOUND' });
      }
      return found;
    } catch (error: any) {
      this.logger.error('Error SERVER_FIND', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: 'Error SERVER_FIND', type: 'SERVER_ERROR' });
    }
  }

  @MessagePattern(ServerActions.SERVER_LIST)
  async list() {
    try {
      this.logger.debug('SERVER_LIST called');
      return await this.serverService.findAll();
    } catch (error: any) {
      this.logger.error('Error SERVER_LIST', error?.message ?? error);
      throw new RpcException({ code: 500, message: 'Error SERVER_LIST', type: 'SERVER_ERROR' });
    }
  }

  @MessagePattern(ServerActions.SERVER_DELETE)
  async delete(@Payload() payload: { id: string }) {
    try {
      this.logger.debug(`SERVER_DELETE payload: ${JSON.stringify(payload)}`);
      const id = payload?.id;
      if (!id) {
        throw new RpcException({ code: 400, message: 'id requerido para delete', type: 'BAD_REQUEST' });
      }
      return await this.serverService.remove(id);
    } catch (error: any) {
      this.logger.error('Error SERVER_DELETE', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: 'Error SERVER_DELETE', type: 'SERVER_ERROR' });
    }
  }
}
