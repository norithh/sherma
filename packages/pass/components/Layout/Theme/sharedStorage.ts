/** The accent lives in `localStorage`, which is not shared with the
 * pages Sherma injects into websites (the autofill dropdown and toasts are iframes
 * whose storage is partitioned per site). Mirroring it in `chrome.storage.local`
 * lets every extension page, injected iframes included, read and follow it. */
type ChangeListener = (changes: Record<string, { newValue?: unknown }>, area: string) => void;

type ExtensionStorage = {
    local?: {
        get: (keys: string[]) => Promise<Record<string, unknown>>;
        set: (items: Record<string, unknown>) => Promise<void>;
    };
    onChanged?: {
        addListener: (listener: ChangeListener) => void;
    };
};

const storage = (): ExtensionStorage | undefined => {
    try {
        return (globalThis as { chrome?: { storage?: ExtensionStorage } }).chrome?.storage;
    } catch {
        return undefined;
    }
};

export const sharedWrite = (key: string, value: string) => {
    try {
        storage()?.local?.set({ [key]: value })?.catch(() => {});
    } catch {
        /* not an extension context: localStorage still holds the value */
    }
};

export const sharedRead = async (keys: string[]): Promise<Record<string, unknown>> => {
    try {
        return (await storage()?.local?.get(keys)) ?? {};
    } catch {
        return {};
    }
};

/** Calls `onChange` with the new values whenever one of `keys` changes. */
export const sharedWatch = (keys: string[], onChange: (items: Record<string, unknown>) => void) => {
    try {
        storage()?.onChanged?.addListener((changes, area) => {
            if (area !== 'local') return;
            const items: Record<string, unknown> = {};
            keys.forEach((key) => {
                if (key in changes) items[key] = changes[key].newValue;
            });
            if (Object.keys(items).length) onChange(items);
        });
    } catch {
        /* not an extension context */
    }
};
