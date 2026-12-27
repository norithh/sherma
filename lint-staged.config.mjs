import fs from 'node:fs';
import path from 'node:path';

// Personal opt-in rules (oxlint.local.mts) must never block or autofix a commit
process.env.PROTON_OXLINT_NO_LOCAL = '1';

/** A workspace is linted with oxlint when its closest package.json has an oxlint `lint` script */
const usesOxlint = (dir) => {
    for (let current = path.resolve(dir); ; current = path.dirname(current)) {
        const manifest = path.join(current, 'package.json');
        if (fs.existsSync(manifest)) {
            return /oxlint/.test(JSON.parse(fs.readFileSync(manifest, 'utf8')).scripts?.lint ?? '');
        }
        if (current === path.dirname(current)) return false;
    }
};

const quote = (files) => files.map((file) => JSON.stringify(file)).join(' ');

/**
 * @type {import('lint-staged').Configuration}
 */
export default {
    '(*.ts|*.tsx|*.js|*.mts)': (files) => {
        const oxlintFiles = files.filter((file) => usesOxlint(path.dirname(file)));
        return [
            ...(oxlintFiles.length ? [`oxlint --fix --max-warnings=0 ${quote(oxlintFiles)}`] : []),
            `oxfmt --write --no-error-on-unmatched-pattern ${quote(files)}`,
        ];
    },
    '(*.scss|.css)': ['oxfmt --write --no-error-on-unmatched-pattern', 'stylelint --fix --allow-empty-input'],
    '(!(package).json|*.md|*.mdx|*.html|*.mjs|*.yml)': 'oxfmt --write --no-error-on-unmatched-pattern',
    'package.json': 'sort-package-json',
    'ci/bin/drive-release/drive-release': 'ci/bin/drive-release/check-binary-platform.sh',
};
