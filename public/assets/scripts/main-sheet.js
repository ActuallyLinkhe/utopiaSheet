import { showReworkNotice } from './main-rework-notice.js?v=17';
import { SUBTRAIT_IDS } from './main-traits.js?v=17';
import { readStorage, writeStorage, createAutosave, encodeSave, decodeSave, exportFilename, persistSave, BACKUP_KEY } from './main-storage.js?v=17';
import { readJSON, loadLanguages, selectLanguage, lookupTranslation } from './main-language.js?v=17';
import { RACE_STAT_KEYS, normalizeCustom as normalizeRace, raceStat, grantedState, validateRaces } from './main-races.js?v=17';
import { CALCULATION_INPUT_IDS, setupCalculations } from './main-calculations.js?v=17';

const byId = id => document.getElementById(id);
const AUTOSAVE_KEY = 'utopiaSheet.autosave';
const LANGUAGE_KEY = 'utopiaSheet.language';
const CUSTOM_RACE_KEY = 'utopiaSheet.customRace';
const raceSelector = byId('race');
const languageSelector = byId('language');
const dialog = byId('custom-race-dialog');
const subtraits = SUBTRAIT_IDS.map(byId);
const fields = [...document.querySelectorAll('.sheet input:not([type="file"]), .sheet select:not(#language), .sheet textarea, #extra-bonuses-dialog input')];
let racesById;
let races;
let languages;
let currentTranslations;
let fallbackTranslations;
let customRace;
let recalculate;
let ready = false;
let lastCustom;
let storageWarned = false;
let preserveAutosave = false;
const autosave = createAutosave(persist);
const normalizeCustom = value => normalizeRace(value, racesById.get('custom'));

function translate(key) {
    return lookupTranslation(key, currentTranslations, fallbackTranslations, languages?.[0]?.dictionary);
}

function renderRaces() {
    const selected = raceSelector.value || 'custom';
    raceSelector.replaceChildren();
    const groups = new Map();
    for (const race of races) {
        let parent = raceSelector;
        if (race.group) {
            if (!groups.has(race.group)) {
                const group = document.createElement('optgroup');
                group.label = translate(race.group);
                raceSelector.append(group);
                groups.set(race.group, group);
            }
            parent = groups.get(race.group);
        }
        const name = race.id === 'custom' && customRace.customName ? customRace.customName : translate(`race.${race.id}`);
        parent.append(new Option(name, race.id));
    }
    raceSelector.value = racesById.has(selected) ? selected : 'custom';
}

function applyRace() {
    const race = raceSelector.value === 'custom' ? customRace : racesById.get(raceSelector.value) || racesById.get('custom');
    for (const key of RACE_STAT_KEYS) {
        const bonus = Number(byId(key + '-bonus').value || 0);
        const value = raceStat(key, race[key], bonus);
        byId(key + '-final').textContent = value;
    }
    for (const subtrait of subtraits) {
        const granted = race.defaultSubtraits.includes(subtrait.id);
        const state = grantedState(subtrait.checked, subtrait.dataset.raceGranted === 'true', granted);
        subtrait.checked = state.checked;
        if (state.raceGranted) subtrait.dataset.raceGranted = 'true';
        else delete subtrait.dataset.raceGranted;
        subtrait.disabled = granted;
    }
    recalculate?.();
}

function changeLanguage(id) {
    const entry = languages.find(item => item.id === id) || languages[0];
    const next = entry.dictionary;
    currentTranslations = next;
    document.documentElement.lang = entry.id;
    languageSelector.value = entry.id;
    languageSelector.setAttribute('aria-label', translate('field.language'));
    for (const element of document.querySelectorAll('[data-i18n]')) {
        element.textContent = translate(element.dataset.i18n);
    }
    byId('notes').placeholder = translate('field.notes');
    byId('custom-race-gear').title = translate('customrace.title');
    byId('custom-race-gear').setAttribute('aria-label', translate('customrace.title'));
    byId('extra-bonuses-gear').title = translate('bonus.title');
    byId('extra-bonuses-gear').setAttribute('aria-label', translate('bonus.title'));
    renderRaces();
    recalculate?.();
}

function collectData() {
    const data = {};
    for (const field of fields) {
        data[field.id] = field.type === 'checkbox' ? {
            checked: field.checked,
            raceGranted: field.dataset.raceGranted === 'true'
        } : field.value;
    }
    data.customRace = normalizeCustom(customRace);
    return data;
}

function defaults() {
    return Object.fromEntries(fields.map(field => [field.id, field.type === 'checkbox' ? field.defaultChecked : field === raceSelector ? 'custom' : field.defaultValue]));
}

function validateSave(data, fallbackCustom = null) {
    return decodeSave(data, { ...defaults(), customRace: fallbackCustom }, racesById, normalizeCustom);
}

function storageWarning() {
    if (!storageWarned) {
        storageWarned = true;
        alert(translate('label.storageerror'));
    }
}

function persist() {
    if (!ready || preserveAutosave) return;
    try {
        const data = encodeSave(collectData());
        persistSave(localStorage, AUTOSAVE_KEY, data, validateSave);
        const serialized = JSON.stringify(data.customRace);
        if (serialized !== lastCustom) {
            if (!writeStorage(CUSTOM_RACE_KEY, data.customRace)) throw new Error('Storage unavailable');
            lastCustom = serialized;
        }
    } catch (error) {
        console.warn(error);
        storageWarning();
    }
}

function loadSheet(data, fallbackCustom = null) {
    const normalized = validateSave(data, fallbackCustom);
    customRace = normalized.customRace;
    renderRaces();
    for (const field of fields) {
        const value = normalized[field.id];
        if (field.type === 'checkbox') {
            field.checked = value.checked;
            delete field.dataset.raceGranted;
        } else {
            field.value = value;
        }
    }
    applyRace();
}

function clearSheet() {
    if (!window.confirm(translate('label.clearconfirm'))) {
        return;
    }
    preserveAutosave = false;
    customRace = normalizeCustom(null);
    renderRaces();
    for (const field of fields) {
        if (field.type === 'checkbox') {
            field.checked = field.defaultChecked;
            delete field.dataset.raceGranted;
            field.disabled = false;
        } else if (field === raceSelector) {
            field.value = 'custom';
        } else {
            field.value = field.defaultValue;
        }
    }
    applyRace();
    autosave.flush();
}

function openCustom() {
    const container = byId('custom-race-fields');
    container.replaceChildren();
    for (const key of ['customName', ...RACE_STAT_KEYS]) {
        const label = document.createElement('label');
        label.textContent = translate(key === 'customName' ? 'customrace.name' : `customrace.${({ constitution: "con", effervescence: "eff", endurance: "end" })[key] ?? key}`);
        const input = document.createElement('input');
        input.name = key;
        input.value = customRace[key];
        if (key === 'customName') {
            input.maxLength = 100;
        } else if (key === 'block' || key === 'dodge') {
            input.pattern = '[0-9]{1,6}d[1-9][0-9]{0,5}';
            input.required = true;
        } else {
            input.type = 'number';
            input.min = '0';
            input.max = '100000';
            input.required = true;
        }
        label.append(input);
        container.append(label);
    }
    const subtraitContainer = byId('custom-race-subtraits');
    subtraitContainer.replaceChildren();
    for (const subtrait of subtraits) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.name = 'defaultSubtraits';
        input.value = subtrait.id;
        input.checked = customRace.defaultSubtraits.includes(subtrait.id);
        label.append(input, document.createTextNode(translate(document.querySelector(`label[for="${subtrait.id}"]`).dataset.i18n)));
        subtraitContainer.append(label);
    }
    dialog.showModal();
}

async function initialize() {
    if (window.location.hostname === 'actuallylinkhe.github.io') {
        byId('creator-link').href = 'https://actuallylinkhe.github.io/';
    } else {
        byId('creator-link').href = 'https://actuallylinkhe.neocities.org/';
    }
    const [raceData, manifest] = await Promise.all([
        readJSON('races.json'),
        readJSON('languages.json', 'lang')
    ]);
    races = validateRaces(raceData);
    racesById = new Map(races.map(race => [race.id, race]));
    languages = await loadLanguages(manifest);
    fallbackTranslations = (languages.find(entry => entry.id === 'pt-BR') || languages[0]).dictionary;
    customRace = normalizeCustom(readStorage(CUSTOM_RACE_KEY) ?? readStorage('utopia_sheet_custom_race'));
    for (const entry of languages) {
        languageSelector.append(new Option(entry.name, entry.id));
    }
    const preferred = readStorage(LANGUAGE_KEY) ?? readStorage('utopia_sheet_language');
    const browser = (navigator.languages || [navigator.language]).map(code => code.toLowerCase());
    changeLanguage(selectLanguage(languages, preferred, browser));
    recalculate = setupCalculations(translate);
    let restored = false;
    let failed = false;
    try {
        for (const key of [AUTOSAVE_KEY, BACKUP_KEY, 'utopia_character_sheet_main_autosave', 'utopia_character_sheet_autosave']) {
            const raw = localStorage.getItem(key);
            if (raw === null) continue;
            try {
                loadSheet(JSON.parse(raw), customRace);
                restored = true;
                if (key === BACKUP_KEY) alert(translate('label.recovered'));
                break;
            } catch (error) {
                failed = true;
                if (error.message === 'label.newersave' && key === AUTOSAVE_KEY) break;
                console.warn(error);
            }
        }
    } catch (error) {
        storageWarning();
    }
    if (!restored) {
        applyRace();
        if (failed) {
            preserveAutosave = true;
            alert(translate('label.restoreerror'));
        }
    }
    languageSelector.addEventListener('change', () => {
        try {
            changeLanguage(languageSelector.value);
            if (!writeStorage(LANGUAGE_KEY, document.documentElement.lang)) storageWarning();
        } catch (error) {
            languageSelector.value = document.documentElement.lang;
            alert(translate('label.error'));
        }
    });
    for (const field of fields) {
        const event = field.tagName === 'SELECT' || field.type === 'checkbox' ? 'change' : 'input';
        field.addEventListener(event, () => {
            if (field === raceSelector || RACE_STAT_KEYS.some(key => field.id === `${key}-bonus`)) {
                applyRace();
            } else if (CALCULATION_INPUT_IDS.has(field.id)) {
                recalculate();
            }
            autosave.schedule();
        });
    }
    window.addEventListener('pagehide', () => autosave.flushPending());
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') autosave.flushPending();
    });
    byId('clear-sheet').addEventListener('click', clearSheet);
    byId('extra-bonuses-gear').addEventListener('click', () => byId('extra-bonuses-dialog').showModal());
    byId('custom-race-gear').addEventListener('click', openCustom);
    byId('custom-race-cancel').addEventListener('click', () => dialog.close());
    byId('custom-race-form').addEventListener('submit', event => {
        event.preventDefault();
        const form = new FormData(event.target);
        customRace = normalizeCustom({
            customName: form.get('customName'),
            block: form.get('block'),
            dodge: form.get('dodge'),
            constitution: Number(form.get('constitution')),
            effervescence: Number(form.get('effervescence')),
            endurance: Number(form.get('endurance')),
            defaultSubtraits: form.getAll('defaultSubtraits')
        });
        renderRaces();
        raceSelector.value = 'custom';
        applyRace();
        autosave.flush();
        dialog.close();
    });
    byId('save-sheet').addEventListener('click', () => {
        autosave.flush();
        const url = URL.createObjectURL(new Blob([JSON.stringify(encodeSave(collectData()), null, 4) + "\n"], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = exportFilename(byId('character-name').value);
        link.click();
        URL.revokeObjectURL(url);
    });
    byId('load-sheet').addEventListener('click', () => {
        byId('file-input').value = '';
        byId('file-input').click();
    });
    byId('file-input').addEventListener('change', async event => {
        try {
            const file = event.target.files[0];
            if (file) {
                loadSheet(JSON.parse(await file.text()));
                preserveAutosave = false;
                autosave.flush();
            }
        } catch (error) {
            alert(translate(error.message === 'label.newersave' ? 'label.newersave' : 'label.invalidsave'));
        }
    });
    ready = true;
    if (restored) persist();
    document.querySelector('.sheet').inert = false;
    showReworkNotice(byId('rework-notice'));
}

document.querySelector('.sheet').inert = true;
initialize().catch(error => {
    console.error(error);
    alert(currentTranslations ? translate('label.error') : 'Unable to initialize utopiaSheet. Please reload the page.');
});
