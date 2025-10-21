import { FindOperator } from "typeorm";
import { PartialType } from '@nestjs/mapped-types';

export class CreateConfigSyncDto {
    id_server: string;
    id_source?: string;
    user: string;
    password: string;
    db_name: string;
    table_list?: Record<string, any>;
    config?: Record<string, any>;
    type?: string;
}

export class UpdateConfigSyncDto extends PartialType(CreateConfigSyncDto) {}

export class FindConfigSyncDto {
    id!: string;
}

export class DeleteConfigSyncDto {
    id!: string;
}

export class ListConfigSyncDto {
    page?: number;
    perPage?: number;
    filters?: Record<string, any>;
}