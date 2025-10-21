import { Module } from '@nestjs/common';
import { ProxyModule } from '../common/proxy/proxy.module';
import { UtilLib } from "../common/libs/util.lib";
import { TypeOrmModule } from "@nestjs/typeorm";

import { ServerController } from './controllers/server.controllers';
import { ServersEntity } from "../common/entities/servers.entity";
import { ServerService } from "./services/server.service";

import { ConfigSyncEntity } from '../common/entities/config-sync.entity';
import { ConfigSyncService } from './services/config-sync.service';
import { ConfigSyncController } from './controllers/config-sync.controller';
import { EncryptionService } from './services/encryption.service';

import { DynamicDbService } from './services/dynamic-db.service';
import { SyncService } from './services/sync.service';
import { SyncController } from './controllers/sync.controller';

@Module({
    imports: [
        ProxyModule,
        TypeOrmModule.forFeature([ServersEntity, ConfigSyncEntity]),
    ],
    controllers: [
        ServerController,
        ConfigSyncController,
        SyncController
    ],
    providers: [
        UtilLib,
        ServerService,
        ConfigSyncService,
        EncryptionService,
        DynamicDbService,
        SyncService
    ],
    exports: [
        ServerService,
        ConfigSyncService,
    ],
})
export class MainModule {}
