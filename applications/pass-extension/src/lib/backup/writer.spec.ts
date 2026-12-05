import type { BackupFolder } from './folder';
import { classifyBackupError, listBackups, pruneBackups, writeBackup } from './writer';

const mockFolder = (initial: string[]) => {
    const files = new Map(initial.map((name) => [name, '']));
    const folder = {
        values: async function* () {
            for (const name of files.keys()) yield { kind: 'file', name };
        },
        removeEntry: vi.fn(async (name: string) => {
            files.delete(name);
        }),
        getFileHandle: vi.fn(async (name: string) => {
            files.set(name, '');
            return {
                name,
                createWritable: async () => ({
                    write: async (data: Blob) => {
                        files.set(name, await data.text());
                    },
                    close: async () => {},
                    abort: async () => {},
                }),
            };
        }),
    } as unknown as BackupFolder;

    return { folder, files };
};

const name = (day: number) => `sherma-backup-2026-11-${String(day).padStart(2, '0')}-120000.csv`;

describe('backup writer', () => {
    test('only lists files matching the backup name, oldest first', async () => {
        const { folder } = mockFolder([name(3), 'notes.txt', name(1), 'sherma-backup-latest.csv', name(2)]);
        expect(await listBackups(folder)).toEqual([name(1), name(2), name(3)]);
    });

    test('prune keeps the newest N and never touches other files', async () => {
        const { folder, files } = mockFolder([name(1), name(2), name(3), name(4), 'notes.txt']);
        expect(await pruneBackups(folder, 2)).toBe(2);
        expect([...files.keys()].sort()).toEqual(['notes.txt', name(3), name(4)]);
    });

    test('prune with keep=0 keeps everything', async () => {
        const { folder, files } = mockFolder([name(1), name(2), name(3)]);
        expect(await pruneBackups(folder, 0)).toBe(3);
        expect(files.size).toBe(3);
    });

    test('writes the backup contents to a new dated file', async () => {
        const { folder, files } = mockFolder([]);
        await writeBackup(folder, new Blob(['a,b\n1,2']));
        const [created] = [...files.keys()];
        expect(created).toMatch(/^sherma-backup-\d{4}-\d{2}-\d{2}-\d{6}\.csv$/);
        expect(files.get(created)).toBe('a,b\n1,2');
    });

    test('classifies folder errors', () => {
        expect(classifyBackupError({ name: 'NotFoundError' }).problem).toBe('missing');
        expect(classifyBackupError({ name: 'NotAllowedError' }).problem).toBe('permission');
        expect(classifyBackupError({ name: 'QuotaExceededError' }).problem).toBe('full');
        expect(classifyBackupError(new Error('boom'))).toEqual({ problem: 'error', message: 'boom' });
    });
});
