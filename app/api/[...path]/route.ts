import { env } from 'cloudflare:workers';
import { handleApi } from '../../../lib/server.mjs';
export const dynamic='force-dynamic';
async function handler(request:Request,context:{params:Promise<{path:string[]}>}){const {path}=await context.params;return handleApi(request,env,path);}
export const GET=handler;
export const POST=handler;
export const PUT=handler;
export const DELETE=handler;
