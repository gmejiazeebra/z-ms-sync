import { FindOperator } from "typeorm";
import { PartialType } from '@nestjs/mapped-types';

export class ServerRegisterDto {
    id: string;
    code: string;
    name: string;
    host: string;
    port: number;
    engine: string;
}

export class CreateServerDto extends PartialType(ServerRegisterDto) {}
export class UpdateServerDto extends PartialType(CreateServerDto) {}
