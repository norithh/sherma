import { obfuscate } from '../../utils/obfuscate/xor';
import { joinShermaNote, overflowTotpToNote, parseShermaTotp, toShermaLine } from './totp';

describe('sherma totp', () => {
    test('round trips a secret on the first note line', () => {
        const note = joinShermaNote(toShermaLine('jbsw y3dp'), 'hello');
        const parsed = parseShermaTotp(note);
        expect(parsed?.secret).toBe('jbswy3dp');
        expect(parsed?.rest).toBe('hello');
        expect(parsed?.uri.startsWith('otpauth://totp/')).toBe(true);
    });

    test('ignores notes without the line', () => {
        expect(parseShermaTotp('just a note')).toBeNull();
        expect(parseShermaTotp('x\nsh://AAAA')).toBeNull();
    });

    test('writes the bare secret as sh://SECRET', () => {
        expect(toShermaLine('jbsw y3dp')).toBe('sh://jbswy3dp');
        expect(toShermaLine('otpauth://totp/Foo?secret=AAAA&digits=6&period=30')).toBe('sh://AAAA');
    });

    test('keeps otpauth options', () => {
        const line = toShermaLine('otpauth://totp/Foo?secret=AAAA&issuer=Foo&digits=8');
        expect(parseShermaTotp(line)?.uri).toContain('digits=8');
    });

    test('overflow moves only past the free slots', () => {
        let free = 1;
        const take = () => free > 0 && Boolean(free--);
        const mk = (totp: string) =>
            ({
                type: 'login',
                content: { totpUri: obfuscate(totp) },
                metadata: { note: obfuscate('n') },
            }) as any;
        const a = overflowTotpToNote(mk('AAAA'), take);
        const b = overflowTotpToNote(mk('BBBB'), take);
        expect(a.content.totpUri.v.length).toBeGreaterThan(0);
        expect(b.content.totpUri.v.length).toBe(0);
        expect(b.metadata.note.v.length).toBeGreaterThan(1);
    });
});

describe('sh:// same-line text', () => {
    test('text after the secret on the first line is note text', () => {
        const parsed = parseShermaTotp('sh://dsadd hello\nworld');
        expect(parsed?.secret).toBe('dsadd');
        expect(parsed?.rest).toBe('hello\nworld');
    });

    test('whitespace right after sh:// means no secret', () => {
        expect(parseShermaTotp('sh://   Autosaved on https://x.vip/')).toBeNull();
    });
});
