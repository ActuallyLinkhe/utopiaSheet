import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculate, CALCULATION_INPUT_IDS } from '../public/assets/scripts/main-calculations.js';
const read = path => readFileSync(new URL(`../public/${path}`, import.meta.url), 'utf8');
const parse = path => JSON.parse(read(path));
const manifest = parse('assets/lang/languages.json');
// Track keys independently for each object, including escaped JSON keys.
function checkDuplicateKeys(source) {
    JSON.parse(source);
    const tokens = source.match(/"(?:\\.|[^"\\])*"|[{}\[\]:,]|[^\s{}\[\]:,"]+/g);
    const stack = [];
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token === '{') stack.push(new Set());
        else if (token === '[') stack.push(null);
        else if (token === '}' || token === ']') stack.pop();
        else if (token.startsWith('"') && tokens[i + 1] === ':') {
            const key = JSON.parse(token);
            assert.ok(!stack.at(-1).has(key), `Duplicate JSON key: ${key}`);
            stack.at(-1).add(key);
        }
    }
}
test('static HTML contains all calculation inputs and outputs', () => {
    const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    for (const id of [...CALCULATION_INPUT_IDS, ...Object.keys(calculate({}))]) assert.ok(html.includes(`id="${id}"`), id);
});
test('JSON syntax and duplicate keys', () => {
    for (const path of ['assets/data/races.json', 'assets/lang/languages.json', ...manifest.map(e => `assets/lang/${e.file}`)]) checkDuplicateKeys(read(path));
    assert.throws(() => checkDuplicateKeys('{"a":1,"a":2}'));
});

test('local HTML assets and module imports exist with consistent revisions', () => {
    const html = read('index.html');
    for (const [, path] of html.matchAll(/(?:src|href)="(assets\/[^"?]+)(?:\?v=11)?"/g)) assert.ok(read(path).length);
    for (const file of ['main-sheet','main-storage','main-races','main-calculations','main-language','main-traits','main-last-updated','main-rework-notice']) {
        for (const [, dependency, revision] of read(`assets/scripts/${file}.js`).matchAll(/from '\.\/(main-[\w-]+\.js)(\?v=\d+)?'/g)) {
            assert.equal(revision, '?v=11');
            assert.ok(read(`assets/scripts/${dependency}`).length);
        }
    }
    assert.ok(html.includes('main-sheet.js?v=11'));
    assert.ok(html.includes('main-sheet.css?v=11'));
    assert.ok(html.includes('main-last-updated.js?v=11'));
    assert.ok(html.includes('rel="canonical" href="https://utopiasheet.neocities.org/"'));
    assert.match(read('assets/css/main-sheet.css'), /--panel-padding:\s*12px;/);
});


test('footer links and responsive groups', () => {
    const html = read('index.html');
    const footer = html.match(/<footer class="sheet-footer">([\s\S]*?)<\/footer>/)[1];
    assert.equal([...footer.matchAll(/class="footer-item"/g)].length, 4);
    assert.equal([...footer.matchAll(/class="footer-separator"/g)].length, 3);
    assert.ok(footer.includes('href="https://github.com/ActuallyLinkhe/utopiaSheet/" id="display-date"'));
    assert.ok(footer.includes('href="https://github.com/ActuallyLinkhe/utopiaSheet/issues">report issues here'));
    assert.ok(footer.includes('id="creator-link"'));
    assert.ok(footer.includes('id="sheet-version"'));
    const css = read('assets/css/main-sheet.css');
    assert.match(css, /@media \(max-width: 650px\) \{\s*\.sheet-footer \.footer-item \{\s*display: block;\s*\}\s*\.sheet-footer \.footer-separator \{\s*display: none;/);
});
