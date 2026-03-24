import { Elysia } from 'elysia';
import { postRoute } from './post';

export const chatRoutes = new Elysia({ prefix: '/chat' })
  .use(postRoute);