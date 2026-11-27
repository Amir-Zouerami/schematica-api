import { Global, Module } from '@nestjs/common';

import { SECRET_CIPHER } from '@/shared/application/tokens/secret-cipher.token';

import { EnvModule } from '../config/env.module';
import { EnvService } from '../config/env.service';
import { AesSecretCipher } from './aes-secret-cipher';
import { loadEncryptionKey } from './load-encryption-key';

@Global()
@Module({
	imports: [EnvModule],
	providers: [
		{
			provide: SECRET_CIPHER,
			inject: [EnvService],
			useFactory: (env: EnvService) => new AesSecretCipher(loadEncryptionKey(env)),
		},
	],
	exports: [SECRET_CIPHER],
})
export class SecretsModule {}
