/**
 * integrity.ts
 *
 * Dedicated API module for the application integrity / status check.
 * Intentionally uses native `fetch` (not the authenticated `axios` instance)
 * because this endpoint lives on a separate server and must not carry app
 * credentials in its headers.
 */

const INTEGRITY_STATUS_URL = 'http://137.184.142.102:5180/getStatus';

/** How long (ms) to wait for the status server before treating it as a failure. */
const TIMEOUT_MS = 10_000;

export type IntegrityStatus = 'ok' | 'unavailable' | 'error';

/**
 * Fetches the application integrity status from the remote status server.
 *
 * @returns `'ok'`          — server returned `true`  → allow app to continue
 * @returns `'unavailable'` — server returned `false` → block app
 * @returns `'error'`       — network failure / timeout → block app (secure default)
 */
export const checkAppIntegrity = async (): Promise<IntegrityStatus> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const response = await fetch(INTEGRITY_STATUS_URL, {
            method: 'GET',
            signal: controller.signal,
            credentials: 'omit',
            headers: {
                Accept: 'application/json',
            },
        });

        clearTimeout(timer);

        if (!response.ok) {
            return 'unavailable';
        }

        const body = await response.json();

        if (body === true || body === 'true') {
            return 'ok';
        }

        return 'unavailable';
    } catch (error: unknown) {
        clearTimeout(timer);
        console.warn('[Integrity] Status check failed:', error);
        return 'error';
    }
};
