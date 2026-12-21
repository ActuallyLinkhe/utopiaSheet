import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeCustom, raceStat, validateRaces } from '../public/assets/scripts/main-races.js';
const races = JSON.parse(readFileSync(new URL('../public/assets/data/races.json', import.meta.url)));
test('race defaults and validation', () => {
    const defaults = races.find(r => r.id === 'custom');
    const r = normalizeCustom({block:'bad', constitution:-1, defaultSubtraits:['GiftVel','invalid']}, defaults);
    assert.equal(r.block, defaults.block); assert.equal(r.constitution, defaults.constitution); assert.deepEqual(r.defaultSubtraits,['subtrait-speed']);
    assert.equal(raceStat('block','2d6',-3),'0d6'); assert.equal(raceStat('constitution',5,2),7);
});
test('race definitions and invalid fields', () => {
    assert.equal(validateRaces(races), races);
    for (const patch of [{id:'human'}, {group:'dwarves'}, {block:'2d0'}, {dodge:12}, {constitution:-1}, {effervescence:1.5}, {endurance:'2'}, {defaultSubtraits:['unknown']}, {defaultSubtraits:['subtrait-speed','subtrait-speed']}]) {
        const copy = structuredClone(races); Object.assign(copy[0], patch);
        assert.throws(() => validateRaces(copy), /Invalid race data/);
    }
    assert.throws(() => validateRaces(races.slice(1)), /missing custom/);
});
