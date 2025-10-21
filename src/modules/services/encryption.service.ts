import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class EncryptionService {
  private readonly key: Buffer

  constructor() {
    const key = process.env.CONFIG_ENCRYPTION_KEY;
    if (!key) {
      throw new InternalServerErrorException('CONFIG_ENCRYPTION_KEY not set');
    }
    this.key = Buffer.from(key, 'utf8');
    if (this.key.length !== 32) {
      const maybeBase64 = Buffer.from(key, 'base64');
      if (maybeBase64.length === 32) {
        this.key = maybeBase64;
      } else {
        throw new InternalServerErrorException('CONFIG_ENCRYPTION_KEY must be 32 bytes (utf8) or base64-encoded 32 bytes');
      }
    }
  }

  encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', this.key, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return `${iv.toString('base64')}:${encrypted.toString('base64')}`;
  }

  decrypt(payload: string): string {
    if (!payload) return '';
    const [ivB64, encB64] = payload.split(':');
    if (!ivB64 || !encB64) return '';
    const iv = Buffer.from(ivB64, 'base64');
    const encrypted = Buffer.from(encB64, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-cbc', this.key, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  }
}
