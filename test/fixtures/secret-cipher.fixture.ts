import { AesSecretCipher } from '@/platform/secrets/aes-secret-cipher';

export const testCipher = new AesSecretCipher(Buffer.alloc(32, 7));
