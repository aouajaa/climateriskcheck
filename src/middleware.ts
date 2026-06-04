import { defineMiddleware } from 'astro:middleware';
import { setD1 } from './lib/db';

export const onRequest = defineMiddleware(async (context, next) => {
  const env = (context.locals as any).runtime?.env;
  if (env?.DB) setD1(env.DB);
  return next();
});
