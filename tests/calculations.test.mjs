import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, signed } from '../public/assets/scripts/main-calculations.js';
import { TRAITS, SUBTRAIT_IDS } from '../public/assets/scripts/main-traits.js';
test('resource and attribute formulas', () => {
    const r = calculate({'character-level': 10, 'body-value': 3, 'mind-value': 2, 'soul-value': 4, 'constitution-final': 5, 'effervescence-final': 6, 'endurance-final': 7, 'trait-bonus': 2});
    assert.deepEqual([r['remaining-points'], r['max-exp'], r['max-shp'], r['max-stamina'], r['max-dhp'], r['max-trait-value']], [1,1000,25,22,38,29]);
});
test('all traits and resistances', () => {
    const values = Object.fromEntries(SUBTRAIT_IDS.map(id => [`${id}-value`, 3]));
    for (const id of ['ice','shock','fire','physical','mind']) values[`${id}-resistance-bonus`] = 2;
    const r = calculate(values, {'subtrait-speed': true});
    assert.equal(r['used-trait-value'],36);
    for (const {id} of TRAITS) { assert.equal(r[`trait-${id}-value`],6); assert.equal(r[`trait-${id}-modifier`],2); }
    for (const id of SUBTRAIT_IDS) assert.equal(r[`${id}-modifier`], id === 'subtrait-speed' ? 0 : -1);
    for (const id of ['ice','shock','fire','physical','mind']) assert.equal(r[`${id}-resistance-final`],3);
    assert.equal(signed(2), '+2');
});

test('resource bonuses increase maximums without affecting experience', () => {
    const r = calculate({'character-level': 10, 'body-value': 3, 'mind-value': 2, 'soul-value': 4, 'constitution-final': 5, 'effervescence-final': 6, 'endurance-final': 7, 'shp-bonus': 4, 'stamina-bonus': 5, 'dhp-bonus': 6});
    assert.deepEqual([r['max-shp'], r['max-stamina'], r['max-dhp'], r['max-exp']], [29,27,44,1000]);
});
