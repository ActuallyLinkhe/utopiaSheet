import { SUBTRAIT_IDS } from './main-traits.js?v=17';

export function readStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

export function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.warn(error);
        return false;
    }
}

export const LEGACY_FIELD_IDS = {
    "charName": "character-name",
    "raceLabel": "race-label",
    "raca": "race",
    "customGear": "custom-race-gear",
    "charLvl": "character-level",
    "clearSheet": "clear-sheet",
    "fileInput": "file-input",
    "corpoVal": "body-value",
    "menteVal": "mind-value",
    "almaVal": "soul-value",
    "pointsLeft": "remaining-points",
    "maxEXP": "max-exp",
    "maxSHP": "max-shp",
    "maxSTAM": "max-stamina",
    "maxDHP": "max-dhp",
    "maxTraitValue": "max-trait-value",
    "currentTraitValue": "used-trait-value",
    "traitBonus": "trait-bonus",
    "annotattions": "notes",
    "customDialog": "custom-race-dialog",
    "customForm": "custom-race-form",
    "customFields": "custom-race-fields",
    "customTraits": "custom-race-subtraits",
    "customCancel": "custom-race-cancel",
    "conFinal": "constitution-final",
    "conBonus": "constitution-bonus",
    "effFinal": "effervescence-final",
    "effBonus": "effervescence-bonus",
    "resFinal": "endurance-final",
    "resBonus": "endurance-bonus",
    "blockFinal": "block-final",
    "blockBonus": "block-bonus",
    "dodgeFinal": "dodge-final",
    "dodgeBonus": "dodge-bonus",
    "geloResFinal": "ice-resistance-final",
    "geloResBonus": "ice-resistance-bonus",
    "choqueResFinal": "shock-resistance-final",
    "choqueResBonus": "shock-resistance-bonus",
    "fogoResFinal": "fire-resistance-final",
    "fogoResBonus": "fire-resistance-bonus",
    "fisicoResFinal": "physical-resistance-final",
    "fisicoResBonus": "physical-resistance-bonus",
    "menteResFinal": "mind-resistance-final",
    "menteResBonus": "mind-resistance-bonus",
    "valAgi": "trait-agility-value",
    "modAgi": "trait-agility-modifier",
    "valFor": "trait-strength-value",
    "modFor": "trait-strength-modifier",
    "valInt": "trait-intellect-value",
    "modInt": "trait-intellect-modifier",
    "valVon": "trait-will-value",
    "modVon": "trait-will-modifier",
    "valApa": "trait-display-value",
    "modApa": "trait-display-modifier",
    "valCha": "trait-charm-value",
    "modCha": "trait-charm-modifier",
    "GiftVel": "subtrait-speed",
    "modVel": "subtrait-speed-modifier",
    "bonusvel": "subtrait-speed-value",
    "GiftDes": "subtrait-dexterity",
    "modDes": "subtrait-dexterity-modifier",
    "bonusdes": "subtrait-dexterity-value",
    "GiftPoder": "subtrait-power",
    "modPoder": "subtrait-power-modifier",
    "bonuspoder": "subtrait-power-value",
    "GiftFort": "subtrait-fortitude",
    "modFort": "subtrait-fortitude-modifier",
    "bonusfort": "subtrait-fortitude-value",
    "GiftEng": "subtrait-engineering",
    "modEng": "subtrait-engineering-modifier",
    "bonuseng": "subtrait-engineering-value",
    "GiftMem": "subtrait-memory",
    "modMem": "subtrait-memory-modifier",
    "bonusmem": "subtrait-memory-value",
    "GiftDeter": "subtrait-resolve",
    "modDeter": "subtrait-resolve-modifier",
    "bonusdeter": "subtrait-resolve-value",
    "GiftPerce": "subtrait-awareness",
    "modPerce": "subtrait-awareness-modifier",
    "bonusperce": "subtrait-awareness-value",
    "GiftPort": "subtrait-portrayal",
    "modPort": "subtrait-portrayal-modifier",
    "bonusport": "subtrait-portrayal-value",
    "GiftFac": "subtrait-stunt",
    "modFac": "subtrait-stunt-modifier",
    "bonusfac": "subtrait-stunt-value",
    "GiftBel": "subtrait-appeal",
    "modBel": "subtrait-appeal-modifier",
    "bonusbel": "subtrait-appeal-value",
    "GiftLing": "subtrait-language",
    "modLing": "subtrait-language-modifier",
    "bonusling": "subtrait-language-value",
    "exp_atual": "current-exp",
    "shp_atual": "current-shp",
    "stam_atual": "current-stamina",
    "dhp_atual": "current-dhp"
};
export const LEGACY_RACE_IDS = {
    "1": "custom",
    "2": "human",
    "3": "automaton",
    "4": "copperdwarf",
    "5": "irondwarf",
    "6": "biotechcyborg",
    "7": "cyberneticcyborg",
    "8": "regaloxtus",
    "9": "brazenoxtus",
    "10": "astuteoxtus",
    "11": "solarelf",
    "12": "lunarelf",
    "13": "twilightelf",
    "14": "angeliccambion",
    "15": "demoniccambion",
    "16": "eldritchcambion"
};

export function migrateSheet(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid sheet');
    data = { ...data };
    for (const [oldId, newId] of Object.entries(LEGACY_FIELD_IDS)) {
        if (!Object.hasOwn(data, newId) && Object.hasOwn(data, oldId)) data[newId] = data[oldId];
    }
    if (Object.hasOwn(LEGACY_RACE_IDS, data.race)) {
        data.race = LEGACY_RACE_IDS[data.race];
    }
    return data;
}

export function createAutosave(save, delay = 300) {
    let timer;
    return {
        schedule() {
            clearTimeout(timer);
            timer = setTimeout(() => { timer = undefined; save(); }, delay);
        },
        flush() {
            clearTimeout(timer);
            timer = undefined;
            save();
        },
        flushPending() {
            if (timer !== undefined) this.flush();
        }
    };
}

export const SAVE_VERSION = 2;
export const BACKUP_KEY = 'utopiaSheet.autosaveBackup';
const groups = {
    attributes: Object.fromEntries(['body','mind','soul'].map(k => [k, `${k}-value`])),
    resources: { exp:'current-exp', shp:'current-shp', stam:'current-stamina', dhp:'current-dhp' },
    racialBonuses: Object.fromEntries(['block','dodge','constitution','effervescence','endurance'].map(k => [k, `${k}-bonus`])),
    resistances: Object.fromEntries(['ice','shock','fire','physical','mind'].map(k => [k, `${k}-resistance-bonus`]))
};
const resourceBonusFields = { shp: 'shp-bonus', stam: 'stamina-bonus', dhp: 'dhp-bonus' };
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const invalid = () => { throw new Error('label.invalidsave'); };
function numeric(v) {
    if (v === '') return '';
    if ((typeof v !== 'number' && typeof v !== 'string') || !String(v).trim() || !Number.isFinite(Number(v))) invalid();
    return Number(v);
}
function string(v) { if (typeof v !== 'string') invalid(); return v; }

export function encodeSave(flat) {
    const character = { name: string(flat['character-name']), race: string(flat.race), level: numeric(flat['character-level']) };
    for (const [group, mapping] of Object.entries(groups)) {
        character[group] = Object.fromEntries(Object.entries(mapping).map(([key,id]) => [key,numeric(flat[id])]));
    }
    character.resourceBonuses = Object.fromEntries(Object.entries(resourceBonusFields).map(([key, id]) => [key, numeric(flat[id] ?? 0)]));
    character.traitBonus = numeric(flat['trait-bonus']);
    character.subtraits = Object.fromEntries(SUBTRAIT_IDS.map(id => [id.slice(9), {
        value: numeric(flat[`${id}-value`]), selected: flat[id]?.checked === true && flat[id]?.raceGranted !== true
    }]));
    character.notes = string(flat.notes);
    return { format:'utopiaSheet', version:SAVE_VERSION, character, customRace:flat.customRace };
}

export function decodeSave(data, defaults, raceIds, normalizeCustom) {
    if (!object(data)) invalid();
    let flat;
    if (Object.hasOwn(data,'format') || Object.hasOwn(data,'version')) {
        if (data.format !== 'utopiaSheet') invalid();
        if (Number.isInteger(data.version) && data.version > SAVE_VERSION) throw new Error('label.newersave');
        if (data.version !== SAVE_VERSION || !object(data.character)) invalid();
        const c = data.character;
        flat = { 'character-name':c.name, race:c.race, 'character-level':c.level, 'trait-bonus':c.traitBonus, notes:c.notes, customRace:data.customRace };
        for (const [group,mapping] of Object.entries(groups)) {
            if (!object(c[group])) invalid();
            for (const [key,id] of Object.entries(mapping)) flat[id] = c[group][key];
        }
        if (Object.hasOwn(c, 'resourceBonuses') && !object(c.resourceBonuses)) invalid();
        for (const [key, id] of Object.entries(resourceBonusFields)) {
            flat[id] = c.resourceBonuses && Object.hasOwn(c.resourceBonuses, key) ? numeric(c.resourceBonuses[key]) : 0;
        }
        if (!object(c.subtraits)) invalid();
        for (const id of SUBTRAIT_IDS) {
            const sub = c.subtraits[id.slice(9)];
            if (!object(sub) || typeof sub.selected !== 'boolean') invalid();
            flat[id] = sub.selected;
            flat[`${id}-value`] = sub.value;
        }
        if (Object.values(flat).some(v => v === undefined)) invalid();
    } else {
        flat = migrateSheet(data);
        if (!Object.hasOwn(flat,'race') || !Object.hasOwn(flat,'character-level')) invalid();
    }
    const result = {};
    for (const [id, fallback] of Object.entries(defaults)) {
        if (id === "customRace") continue;
        const value = Object.hasOwn(flat,id) ? flat[id] : fallback;
        if (SUBTRAIT_IDS.includes(id)) {
            if (typeof value !== 'boolean' && (!object(value) || typeof value.checked !== 'boolean' || (value.raceGranted !== undefined && typeof value.raceGranted !== 'boolean'))) invalid();
            result[id] = { checked: typeof value === 'boolean' ? value : value.checked && !value.raceGranted, raceGranted:false };
        } else if (['character-name','race','notes'].includes(id)) result[id] = string(value);
        else result[id] = numeric(value);
    }
    if (!raceIds.has(result.race)) invalid();
    if (flat.customRace != null && !object(flat.customRace)) invalid();
    result.customRace = normalizeCustom(flat.customRace ?? defaults.customRace);
    if (data.version === SAVE_VERSION) {
        if (!object(flat.customRace)) invalid();
        for (const key of ['customName','block','dodge','constitution','effervescence','endurance']) {
            if (flat.customRace[key] !== result.customRace[key]) invalid();
        }
        if (!Array.isArray(flat.customRace.defaultSubtraits) || flat.customRace.defaultSubtraits.length !== result.customRace.defaultSubtraits.length || new Set(flat.customRace.defaultSubtraits).size !== flat.customRace.defaultSubtraits.length || flat.customRace.defaultSubtraits.some(id => !result.customRace.defaultSubtraits.includes(id))) invalid();
    }
    return result;
}

export function exportFilename(name) {
    let safe = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim().replace(/[. ]+$/g,'').slice(0,150);
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(safe)) safe = `_${safe}`;
    return `${safe || 'character'}.json`;
}

export function persistSave(storage, key, data, validate) {
    const next = JSON.stringify(data);
    const previous = storage.getItem(key);
    if (previous === next) return;
    if (previous !== null) {
        let valid = false;
        try { validate(JSON.parse(previous)); valid = true; } catch { /* retain existing backup */ }
        if (valid) storage.setItem(BACKUP_KEY, previous);
    }
    storage.setItem(key,next);
}
