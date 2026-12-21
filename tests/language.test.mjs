import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateManifest, validateDictionary, lookupTranslation, selectLanguage } from '../public/assets/scripts/main-language.js';
const read = path => readFileSync(new URL(`../public/${path}`, import.meta.url), 'utf8');
const parse = path => JSON.parse(read(path));
const races = parse('assets/data/races.json');
const manifest = parse('assets/lang/languages.json');
const dictionaries = manifest.map(entry => parse(`assets/lang/${entry.file}`));
test('language preference and fallback', () => {
    const languages = [{id:'pt-BR'},{id:'en'}];
    assert.equal(selectLanguage(languages,'en',['pt-br']),'en');
    assert.equal(selectLanguage(languages,null,['en-us']),'en');
    assert.equal(selectLanguage(languages,null,['fr']),'pt-BR');
});
test('manifest and dictionary validation', () => {
    validateManifest(manifest);
    for (const dictionary of dictionaries) validateDictionary(dictionary);
    assert.throws(() => validateManifest([...manifest, manifest[0]]));
    assert.throws(() => validateManifest([{id:'en',name:'English',file:'../en.json'}]));
    assert.throws(() => validateDictionary([]));
    assert.throws(() => validateDictionary({a:42}));
});
test('translation parity and static HTML coverage', () => {
    const keys = Object.keys(dictionaries[0]);
    for (const dictionary of dictionaries) {
        assert.deepEqual(Object.keys(dictionary), keys);
        for (const value of Object.values(dictionary)) assert.ok(typeof value === 'string' && value.trim());
        for (const match of read('index.html').matchAll(/data-i18n="([^"]+)"/g)) assert.ok(Object.hasOwn(dictionary, match[1]), match[1]);
    }
});
test('JavaScript translation references including generated keys', () => {
    const keys = new Set(['customrace.name','customrace.block','customrace.dodge','customrace.con','customrace.eff','customrace.end']);
    for (const race of races) { keys.add(`race.${race.id}`); if (race.group) keys.add(race.group); }
    for (const file of ['main-sheet.js','main-calculations.js']) {
        for (const match of read(`assets/scripts/${file}`).matchAll(/['"]((?:label|field|customrace)\.[a-z]+)['"]/g)) keys.add(match[1]);
    }
    for (const dictionary of dictionaries) for (const key of keys) assert.ok(Object.hasOwn(dictionary,key), key);
});
test('translation fallback skips invalid values', (t) => {
    assert.equal(lookupTranslation('x',{x:'selected'},{x:'fallback'},{}),'selected');
    assert.equal(lookupTranslation('x',{x:''},{x:'fallback'},{}),'fallback');
    assert.equal(lookupTranslation('x',{x:42},{},{x:'first'}),'first');
    const warning = t.mock.method(console, 'warn', () => {});
    assert.equal(lookupTranslation('missing',{},{},{}),'missing');
    assert.equal(lookupTranslation('missing',{},{},{}),'missing');
    assert.equal(warning.mock.callCount(), 1);
    assert.deepEqual(warning.mock.calls[0].arguments, ['Missing translation: missing']);
});
