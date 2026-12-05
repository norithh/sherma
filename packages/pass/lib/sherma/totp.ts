import type { ItemImportIntent } from '../../types/data/items.dto';
import { deobfuscate, obfuscate } from '../../utils/obfuscate/xor';

const PREFIX = 'sh://';
const KEPT = ['issuer', 'period', 'digits', 'algorithm'];
const DEFAULTS: Record<string, string> = { period: '30', digits: '6', algorithm: 'SHA1' };

/** A 2FA secret kept on the first line of a note, as `sh://SECRET`.
 * Non-default options trail as a query: `sh://SECRET?digits=8`. */
export const parseShermaTotp = (note: string) => {
    const nl = note.indexOf('\n');
    const first = (nl === -1 ? note : note.slice(0, nl)).trim();
    if (!first.startsWith(PREFIX)) return null;

    /** The secret is the first word; anything after it on the line is note text */
    const [, token, tail] = first.slice(PREFIX.length).match(/^(\S*)\s*(.*)$/)!;
    const [secret, query = ''] = token.split('?');
    if (!secret) return null;
    const line = `${PREFIX}${token}`;
    const below = nl === -1 ? '' : note.slice(nl + 1);

    const params = new URLSearchParams(query);

    params.set('secret', secret);
    const label = encodeURIComponent(params.get('issuer') || 'Sherma');
    return {
        line,
        secret,
        rest: tail && below ? `${tail}\n${below}` : tail || below,
        uri: `otpauth://totp/${label}?${params}`,
    };
};

/** Accepts a bare secret or an otpauth:// URI. Returns '' for empty input.
 * An otpauth:// URI that is not a valid TOTP link is returned untouched. */
export const toShermaLine = (input: string) => {
    const value = input.trim();
    if (!value) return '';

    const params = new URLSearchParams();
    let secret = value;
    if (value.startsWith('otpauth://')) {
        try {
            const url = new URL(value);
            if (url.hostname !== 'totp' || !url.searchParams.get('secret')) return value;
            secret = url.searchParams.get('secret')!;
            KEPT.forEach((key) => {
                const v = url.searchParams.get(key);
                if (v && v !== DEFAULTS[key]) params.set(key, v);
            });
        } catch {
            return value;
        }
    }
    secret = secret.replace(/\s/g, '');
    const extras = params.toString();
    return `${PREFIX}${secret}${extras ? `?${extras}` : ''}`;
};

export const joinShermaNote = (line: string, rest: string) => (line ? (rest ? `${line}\n${rest}` : line) : rest);

/** Past the plan's free 2FA slots, moves an imported login's secret into a Sherma note line. */
export const overflowTotpToNote = <T extends ItemImportIntent>(item: T, takeSlot: () => boolean): T => {
    if (item.type !== 'login') return item;

    const totpUri = deobfuscate(item.content.totpUri);
    if (!totpUri || takeSlot()) return item;

    const note = joinShermaNote(toShermaLine(totpUri), deobfuscate(item.metadata.note));
    return {
        ...item,
        content: { ...item.content, totpUri: obfuscate('') },
        metadata: { ...item.metadata, note: obfuscate(note) },
    };
};
