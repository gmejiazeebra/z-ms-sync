// import * as process from 'process';

export function RabbitMQ() {
  return {
    AuthQueue: process.env.MQ_AUTH_QUEUE,
    ManagementQueue: process.env.MQ_ING_ALL_MANAGEMENT_QUEUE,
    ServerQueue: process.env.MQ_SERVER_QUEUE
  };
}

export function Configs() {
  return {
    jwtSecret: process.env.JWT_SECRET,
    jwtExpire: process.env.JWT_EXPIRES_IN,
  };
}

export enum ServerActions {
  SERVER_REGISTER = 'SERVER_REGISTER',
  SERVER_CREATE = 'SERVER_CREATE',
  SERVER_UPDATE = 'SERVER_UPDATE',
  SERVER_FIND = 'SERVER_FIND',
  SERVER_LIST = 'SERVER_LIST',
  SERVER_DELETE = 'SERVER_DELETE'
}

export enum ConfigSyncActions {
  CONFIG_CREATE = 'CONFIG_CREATE',
  CONFIG_UPDATE = 'CONFIG_UPDATE',
  CONFIG_FIND = 'CONFIG_FIND',
  CONFIG_LIST = 'CONFIG_LIST',
  CONFIG_DELETE = 'CONFIG_DELETE',
}

export enum SyncActions {
  SYNC_ONE = 'SYNC_ONE',
  SYNC_ALL = 'SYNC_ALL',
}

