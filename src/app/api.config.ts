/**
 * Basis-URL van de n8n-webhooks voor de site zelf.
 *
 * Tijdens `ng serve` stuurt proxy.conf.json alles onder /webhook door naar n8n,
 * dus een relatief pad is genoeg (en je hebt geen CORS-gedoe).
 * Draait de site ergens anders, zet hier dan de volledige URL neer.
 */
export const API_BASE_URL = '/webhook/escaperoom';

/**
 * Volledige n8n-URL voor de klaar-links die je op andere apparaten gebruikt
 * (die apparaten gaan niet via de proxy van de site).
 */
export const N8N_PUBLIC_URL = 'http://192.168.1.46:5678/webhook/escaperoom';

/** Hoe vaak (ms) de site de groepen opnieuw ophaalt bij n8n. */
export const POLL_INTERVAL_MS = 5000;
