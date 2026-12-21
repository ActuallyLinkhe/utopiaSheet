import { LEGACY_FIELD_IDS } from './main-storage.js?v=17';
import { SUBTRAIT_IDS } from './main-traits.js?v=17';
export const RACE_STAT_KEYS = ['block', 'dodge', 'constitution', 'effervescence', 'endurance'];

export function normalizeCustom(value, defaults) {
    if (value && typeof value === 'object') {
        value = {
            ...value,
            constitution: value.constitution ?? value.con,
            effervescence: value.effervescence ?? value.eff,
            endurance: value.endurance ?? value.res,
            defaultSubtraits: (value.defaultSubtraits ?? value.traits ?? [])
        };
        if (Array.isArray(value.defaultSubtraits)) {
            value.defaultSubtraits = value.defaultSubtraits.map(id => LEGACY_FIELD_IDS[id] ?? id);
        }
    }
    const result = {
        customName: '',
        block: defaults.block,
        dodge: defaults.dodge,
        constitution: defaults.constitution,
        effervescence: defaults.effervescence,
        endurance: defaults.endurance,
        defaultSubtraits: [...defaults.defaultSubtraits]
    };
    if (!value || typeof value !== 'object') {
        return result;
    }
    result.customName = typeof value.customName === 'string' ? value.customName.trim().slice(0, 100) : '';
    for (const key of RACE_STAT_KEYS) {
        const v = value[key];
        if (key === 'block' || key === 'dodge') {
            if (typeof v === 'string' && /^\d{1,6}d[1-9]\d{0,5}$/.test(v)) {
                result[key] = v;
            }
        } else if (Number.isSafeInteger(v) && v >= 0 && v <= 100000) {
            result[key] = v;
        }
    }
    if (Array.isArray(value.defaultSubtraits)) {
        result.defaultSubtraits = SUBTRAIT_IDS.filter(id => value.defaultSubtraits.includes(id));
    }
    return result;
}

export function raceStat(key, base, bonus) {
    if (key === 'block' || key === 'dodge') {
        const [count, sides] = base.split('d').map(Number);
        return `${Math.max(0, count + bonus)}d${sides}`;
    }
    return base + bonus;
}

export function grantedState(checked, raceGranted, granted) {
    return granted ? { checked: true, raceGranted: raceGranted || !checked }
        : { checked: raceGranted ? false : checked, raceGranted: false };
}

export function validateRaces(races) {
    if (!Array.isArray(races)) throw new Error('Invalid race data: expected an array');
    const ids = new Set();
    for (const [index, race] of races.entries()) {
        const fail = (key, reason) => { throw new Error(`Invalid race data: ${race?.id ?? index}; ${key}: ${reason}`); };
        if (!race || typeof race !== 'object' || Array.isArray(race)) fail('entry', 'expected an object');
        if (typeof race.id !== 'string' || !/^[a-z][a-z0-9]*$/.test(race.id) || ids.has(race.id)) fail('id', 'invalid or duplicate identifier');
        ids.add(race.id);
        if (race.group !== null && (typeof race.group !== 'string' || !/^group\.[a-z][a-z0-9]*$/.test(race.group))) fail('group', 'expected a group translation key or null');
        for (const key of RACE_STAT_KEYS) {
            const value = race[key];
            if (key === 'block' || key === 'dodge') {
                if (typeof value !== 'string' || !/^\d{1,6}d[1-9]\d{0,5}$/.test(value)) fail(key, 'invalid dice notation');
            } else if (!Number.isSafeInteger(value) || value < 0) fail(key, 'expected a nonnegative integer');
        }
        if (!Array.isArray(race.defaultSubtraits)) fail('defaultSubtraits', 'expected an array');
        const seen = new Set();
        for (const id of race.defaultSubtraits) {
            if (!SUBTRAIT_IDS.includes(id) || seen.has(id)) fail('defaultSubtraits', `unknown or duplicate subtrait: ${id}`);
            seen.add(id);
        }
    }
    if (!ids.has('custom')) throw new Error('Invalid race data: missing custom race');
    return races;
}
