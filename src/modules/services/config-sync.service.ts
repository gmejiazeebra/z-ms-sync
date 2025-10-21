// src/config-sync/config-sync.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigSyncEntity } from '../../common/entities/config-sync.entity';
import { EncryptionService } from './encryption.service';
import { CreateConfigSyncDto, UpdateConfigSyncDto, ListConfigSyncDto } from '../dto/config-sync.dto';

@Injectable()
export class ConfigSyncService {
  constructor(
    @InjectRepository(ConfigSyncEntity)
    private readonly repo: Repository<ConfigSyncEntity>,
    private readonly encryptionService: EncryptionService,
  ) {}

  async create(dto: CreateConfigSyncDto): Promise<ConfigSyncEntity> {
    if (dto.type === 'TARGET' && !dto.id_source) {
      throw new BadRequestException('id_source is required when type=TARGET');
    }

    const encrypted = this.encryptionService.encrypt(dto.password);
    const entity = this.repo.create({ ...dto, password: encrypted });
    const saved = await this.repo.save(entity);

    saved.password = this.encryptionService.decrypt(saved.password);
    return saved;
  }

  async update(id: string, dto: UpdateConfigSyncDto): Promise<ConfigSyncEntity> {
    const found = await this.repo.findOne({ where: { id } });
    if (!found) throw new NotFoundException('ConfigSync not found');

    if (dto.password) {
      dto.password = this.encryptionService.encrypt(dto.password);
    }

    const merged = this.repo.merge(found, dto);
    const saved = await this.repo.save(merged);
    saved.password = this.encryptionService.decrypt(saved.password);
    return saved;
  }

  async findOne(id: string, decryptPassword = true): Promise<ConfigSyncEntity> {
    const found = await this.repo.findOne({ where: { id } });
    if (!found) throw new NotFoundException('ConfigSync not found');
    if (decryptPassword) {
      found.password = this.encryptionService.decrypt(found.password);
    }
    return found;
  }

  async list(params: ListConfigSyncDto) {
    const page = params?.page && params.page > 0 ? params.page : 1;
    const perPage = params?.perPage && params.perPage > 0 ? params.perPage : 10;
    const skip = (page - 1) * perPage;

    const qb = this.repo.createQueryBuilder('c');

    if (params?.filters) {
      Object.keys(params.filters).forEach((key) => {
        if (['id_server', 'type', 'state'].includes(key)) {
          qb.andWhere(`c.${key} = :${key}`, { [key]: params.filters[key] });
        }
      });
    }

    const [items, total] = await qb.skip(skip).take(perPage).getManyAndCount();
    // desencriptar passwords si los quieres devolver (opcional)
    const itemsDecrypted = items.map((it) => {
      (it as any).password = this.encryptionService.decrypt(it.password);
      return it;
    });

    return {
      items: itemsDecrypted,
      total,
      page,
      perPage,
      totalPages: Math.ceil(total / perPage),
    };
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const res = await this.repo.delete(id);
    return { deleted: res.affected > 0 };
  }
}
