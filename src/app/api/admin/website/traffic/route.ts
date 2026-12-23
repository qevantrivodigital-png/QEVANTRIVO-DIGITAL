import { admin, json } from '@/lib/api';
import { getTraffic, TRAFFIC_RANGES } from '@/lib/traffic';
export const GET = admin(async (req) => { const k = req.nextUrl.searchParams.get('range') ?? '30d'; return json(await getTraffic((k in TRAFFIC_RANGES ? k : '30d') as keyof typeof TRAFFIC_RANGES)); });
