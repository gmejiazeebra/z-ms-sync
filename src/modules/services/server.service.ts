// src/modules/server/services/server.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RpcException } from '@nestjs/microservices';
import { ServersEntity } from 'src/common/entities/servers.entity';
import { ServerRegisterDto, CreateServerDto, UpdateServerDto } from '../dto/server.dto';
import { UtilLib } from 'src/common/libs/util.lib'; // ajusta ruta

@Injectable()
export class ServerService {
  private readonly logger = new Logger(ServerService.name);
  private readonly util = new UtilLib();

  constructor(
    @InjectRepository(ServersEntity)
    private readonly serverRepository: Repository<ServersEntity>,
  ) {}

  async create(createDto: CreateServerDto): Promise<ServersEntity> {
    try {
      if (!createDto) {
        throw new RpcException({ code: 400, message: 'Payload vacío', type: 'BAD_REQUEST' });
      }

      if (!createDto.host || createDto.port === undefined || !createDto.engine) {
        throw new RpcException({
          code: 400,
          message: 'Para crear un servidor se requieren host, port y engine',
          type: 'BAD_REQUEST',
        });
      }

      const portNum = typeof createDto.port === 'string'
        ? parseInt(createDto.port as any, 10)
        : createDto.port;

      if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
        throw new RpcException({
          code: 400,
          message: 'port debe ser un entero entre 1 y 65535',
          type: 'BAD_REQUEST',
        });
      }

      const now = new Date(this.util.getNowStringDate());

      const entity = this.serverRepository.create({
        id: createDto.id ?? undefined,
        code: createDto.code ?? null,
        name: createDto.name ?? null,
        host: createDto.host,
        port: portNum,
        engine: createDto.engine,
        state: 1,
        createdAt: now,
      });

      const saved = await this.serverRepository.save(entity);
      this.logger.log(`Servidor creado id=${saved.id}`);
      return saved;
    } 
    catch (error: any) {
      this.logger.error('Error create server', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: error?.message || 'Error creando servidor', type: 'SERVER_ERROR' });
    }
  }

  async update(id: string, updateDto: UpdateServerDto): Promise<ServersEntity> {
    try {
      if (!id) {
        throw new RpcException({ code: 400, message: 'id requerido', type: 'BAD_REQUEST' });
      }

      const server = await this.serverRepository.findOne({ where: { id, state: 1 } });
      if (!server) {
        throw new RpcException({ code: 404, message: 'Servidor no encontrado', type: 'NOT_FOUND' });
      }

      const now = new Date(this.util.getNowStringDate());

      server.code = updateDto.code ?? server.code;
      server.name = updateDto.name ?? server.name;
      server.host = updateDto.host ?? server.host;
      server.updatedAt = now;

      if (updateDto.port !== undefined) {
        const portNum = typeof updateDto.port === 'string' ? parseInt(updateDto.port as any, 10) : updateDto.port;
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
          throw new RpcException({
            code: 400,
            message: 'port debe ser un entero entre 1 y 65535',
            type: 'BAD_REQUEST',
          });
        }
        server.port = portNum;
      }

      server.engine = updateDto.engine ?? server.engine;
      server.updatedAt = new Date(this.util.getNowStringDate());

      const updated = await this.serverRepository.save(server);
      this.logger.log(`Servidor actualizado id=${updated.id}`);
      return updated;
    } 
    catch (error: any) {
      this.logger.error('Error update server', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: error?.message || 'Error actualizando servidor', type: 'SERVER_ERROR' });
    }
  }

  async findOne(id: string, includeInactive = false): Promise<ServersEntity | null> {
    try {
      if (!id) return null;
      const where = includeInactive ? { id } : { id, state: 1 };
      const server = await this.serverRepository.findOne({ where });
      return server ?? null;
    } 
    catch (error: any) {
      this.logger.error('Error findOne server', error?.message ?? error);
      throw new RpcException({ code: 500, message: error?.message || 'Error buscando servidor', type: 'SERVER_ERROR' });
    }
  }

  async findAll(): Promise<ServersEntity[]> {
    try {
      const list = await this.serverRepository.find({ where: { state: 1 } });
      return list;
    } 
    catch (error: any) {
      this.logger.error('Error findAll servers', error?.message ?? error);
      throw new RpcException({ code: 500, message: error?.message || 'Error listando servidores', type: 'SERVER_ERROR' });
    }
  }

  async remove(id: string): Promise<{ id: string; deleted: boolean }> {
    try {
      if (!id) {
        throw new RpcException({ code: 400, message: 'id requerido', type: 'BAD_REQUEST' });
      }
      const server = await this.serverRepository.findOne({ where: { id, state: 1 } });
      if (!server) {
        throw new RpcException({ code: 404, message: 'Servidor no encontrado', type: 'NOT_FOUND' });
      }

      server.state = 0;
      server.updatedAt = new Date(this.util.getNowStringDate());
      await this.serverRepository.save(server);
      this.logger.log(`Servidor marcado como eliminado id=${id}`);
      return { id, deleted: true };
    } 
    catch (error: any) {
      this.logger.error('Error remove server', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: error?.message || 'Error eliminando servidor', type: 'SERVER_ERROR' });
    }
  }

  async register(serverRegisterDto: ServerRegisterDto): Promise<ServersEntity> {
    try {
      if (!serverRegisterDto) {
        throw new RpcException({ code: 400, message: 'Payload vacío', type: 'BAD_REQUEST' });
      }

      const { id } = serverRegisterDto;
      const exists = id ? await this.findOne(id) : null;

      if (!exists) {
        // crear
        const createDto: CreateServerDto = {
          code: serverRegisterDto.code,
          name: serverRegisterDto.name,
          host: serverRegisterDto.host as any,
          port: serverRegisterDto.port as any,
          engine: serverRegisterDto.engine,
        };
        return await this.create(createDto);
      } else {
        const updateDto: UpdateServerDto = {
          code: serverRegisterDto.code,
          name: serverRegisterDto.name,
          host: serverRegisterDto.host as any,
          port: serverRegisterDto.port as any,
          engine: serverRegisterDto.engine,
        };
        return await this.update(id, updateDto);
      }
    } 
    catch (error: any) {
      this.logger.error('Error register (upsert) server', error?.message ?? error);
      if (error instanceof RpcException) throw error;
      throw new RpcException({ code: 500, message: error?.message || 'Error en register', type: 'SERVER_ERROR' });
    }
  }
}
