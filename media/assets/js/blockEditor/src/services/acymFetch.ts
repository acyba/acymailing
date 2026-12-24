/**
 * AcyMailing PHP controllers respond with the envelope:
 *   { error?: boolean, message?: string, data?: <payload> }
 * Wrapper unwraps `data` and throws AcymFetchError on HTTP/network/parse/server failures.
 */

export type AcymJsonEnvelope<T = unknown> = {
    error?: boolean;
    message?: string;
    data?: T;
};

export class AcymFetchError extends Error {
    readonly status?: number;

    constructor(message: string, status?: number) {
        super(message);
        this.name = 'AcymFetchError';
        this.status = status;
    }
}

// Dispatched on every answer from the site: each request extends the PHP session (SessionExpiryWarning)
export const SESSION_ACTIVITY_EVENT = 'acym:session-activity';

export function markSessionActivity(): void {
    window.dispatchEvent(new Event(SESSION_ACTIVITY_EVENT));
}

async function performFetch(url: string, init?: RequestInit): Promise<Response> {
    try {
        const response = await fetch(url, init);
        if (!response.ok) {
            throw new AcymFetchError(`HTTP ${response.status} ${response.statusText}`, response.status);
        }
        markSessionActivity();
        return response;
    } catch (e) {
        if (e instanceof AcymFetchError) throw e;
        if ((e as { name?: string }).name === 'AbortError') throw e;
        throw new AcymFetchError(`Network error: ${(e as Error).message}`);
    }
}

export function parseAcymEnvelope<T = unknown>(body: string, status?: number): AcymJsonEnvelope<T> {
    try {
        return JSON.parse(body) as AcymJsonEnvelope<T>;
    } catch {
        const start = body.indexOf('{');
        const end = body.lastIndexOf('}');
        if (start !== -1 && end > start) {
            try {
                const recovered = JSON.parse(body.slice(start, end + 1)) as AcymJsonEnvelope<T>;
                console.warn('AcyMailing response had unexpected output before the JSON:', body.slice(0, start).trim());
                return recovered;
            } catch {
                // The leading noise wasn't just a notice, fall through to the hard error below.
            }
        }
        throw new AcymFetchError(`Invalid JSON response: ${body.slice(0, 300)}`, status);
    }
}

// Re-throws AbortError untouched so callers can use AbortController.
export async function acymFetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T> {
    const response = await performFetch(url, init);
    const envelope = parseAcymEnvelope<T>(await response.text(), response.status);
    if (envelope.error) {
        throw new AcymFetchError(envelope.message || 'Server reported an error', response.status);
    }
    return envelope.data as T;
}

