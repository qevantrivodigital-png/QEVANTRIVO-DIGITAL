import { admin, json } from '@/lib/api';
import { adminComm } from '@/lib/workforce-ai';
export const GET = admin(async () => json(await adminComm()));
