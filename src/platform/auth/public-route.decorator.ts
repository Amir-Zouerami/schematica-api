import { type CustomDecorator, SetMetadata } from '@nestjs/common';

export const publicRouteMetadataKey = 'schematica:public-route';

/** Opts one handler or controller out of authentication. Everything else requires an actor. */
export const PublicRoute = (): CustomDecorator<string> => SetMetadata(publicRouteMetadataKey, true);
