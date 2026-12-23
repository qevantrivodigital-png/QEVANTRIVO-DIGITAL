import { query } from './db';

const PLAN_COLS = `id, service_slug, name, tagline, price::float8 AS price, currency, billing, features, delivery_days, popular, status, sort_order`;
const OFFER_COLS = `id, title, description, service_slug, plan_id, discount_type, discount_value::float8 AS discount_value, code, to_char(starts_on,'YYYY-MM-DD') AS starts_on, to_char(ends_on,'YYYY-MM-DD') AS ends_on, terms, status`;
/** An offer is live when published and today falls inside its optional date window. */
export const LIVE_OFFER = `status='published' AND (starts_on IS NULL OR starts_on <= CURRENT_DATE) AND (ends_on IS NULL OR ends_on >= CURRENT_DATE)`;

export const listPublishedPlans = (service?: string) => query<any>(`SELECT ${PLAN_COLS} FROM pricing_plans WHERE status='published' ${service ? 'AND service_slug=$1' : ''} ORDER BY service_slug, sort_order, price NULLS LAST, id`, service ? [service] : []);
export const listLiveOffers = (service?: string) => query<any>(`SELECT ${OFFER_COLS} FROM offers WHERE ${LIVE_OFFER} ${service ? 'AND (service_slug=$1 OR service_slug IS NULL OR plan_id IN (SELECT id FROM pricing_plans WHERE service_slug=$1))' : ''} ORDER BY ends_on NULLS LAST, id DESC`, service ? [service] : []);
