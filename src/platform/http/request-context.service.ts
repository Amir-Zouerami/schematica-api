import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';

import type { ClientAddressProvider } from '@/shared/application/types/client-address-provider.interface';

import type { RequestContext } from './types/request-context.type';

/**
 * Stores request metadata in async-local storage. This gives platform services and future use-cases
 * access to correlation data without coupling inner layers to Express or Nest request objects.
 */
@Injectable()
export class RequestContextService implements ClientAddressProvider {
	private readonly storage = new AsyncLocalStorage<RequestContext>();

	run<TValue>(context: RequestContext, callback: () => TValue): TValue {
		return this.storage.run(context, callback);
	}

	getCurrent(): RequestContext | undefined {
		return this.storage.getStore();
	}

	getClientAddress(): string {
		return this.getCurrent()?.remoteAddress ?? 'unknown';
	}

	getRequestId(): string | undefined {
		return this.getCurrent()?.requestId;
	}
}
