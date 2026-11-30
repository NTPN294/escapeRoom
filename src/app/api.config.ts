/**
 * Basis-URL van de n8n-webhooks.
 *
 * Tijdens `ng serve` stuurt proxy.conf.json alles onder /webhook door naar n8n,
 * dus een relatief pad is genoeg (en je hebt geen CORS-gedoe).
 * Draait de site ergens anders, zet hier dan de volledige URL neer,
 * bijv. 'https://jouw-n8n.example.com/webhook/escaperoom'.
 */
export const API_BASE_URL = '/webhook/escaperoom';

/** Hoe vaak (ms) de site de groepen opnieuw ophaalt bij n8n. */
export const POLL_INTERVAL_MS = 5000;
