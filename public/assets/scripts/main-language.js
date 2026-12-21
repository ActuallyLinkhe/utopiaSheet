export async function readJSON(file, directory = 'data') {
    const url = new URL(`../${directory}/${file}`, import.meta.url);
    if (directory === 'lang') {
        url.searchParams.set('v', Date.now().toString());
    }
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
        throw new Error(`Could not load ${file}`);
    }
    return response.json();
}

export async function loadLanguages(manifest) {
    validateManifest(manifest);
    const available = await Promise.all(manifest.map(async entry => {
        try {
            const dictionary = await readJSON(entry.file, 'lang');
            validateDictionary(dictionary);
            return { ...entry, dictionary };
        } catch (error) {
            console.warn(`Skipping unavailable language: ${entry.id}`, error);
            return null;
        }
    }));
    const languages = available.filter(Boolean);
    if (!languages.length) {
        throw new Error('No available languages');
    }
    return languages;
}

export function selectLanguage(languages, preferred, browser) {
    const detected = browser.map(code => languages.find(entry => entry.id.toLowerCase() === code) || languages.find(entry => entry.id.split('-')[0].toLowerCase() === code.split('-')[0])).find(Boolean);
    return languages.find(entry => entry.id === preferred)?.id || detected?.id || languages[0].id;
}

export function validateManifest(manifest) {
    if (!Array.isArray(manifest) || !manifest.length) throw new Error('Invalid language manifest: expected a nonempty array');
    const ids = new Set();
    const files = new Set();
    for (const entry of manifest) {
        if (!entry || typeof entry.id !== 'string' || !/^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/i.test(entry.id) ||
            typeof entry.name !== 'string' || !entry.name.trim() ||
            typeof entry.file !== 'string' || !/^[a-z0-9_-]+\.json$/i.test(entry.file) ||
            ids.has(entry.id.toLowerCase()) || files.has(entry.file.toLowerCase())) {
            throw new Error(`Invalid or duplicate language manifest entry: ${entry?.id ?? '(unknown)'}`);
        }
        ids.add(entry.id.toLowerCase());
        files.add(entry.file.toLowerCase());
    }
    return manifest;
}

const validTranslation = value => typeof value === 'string' && Boolean(value.trim());

export function validateDictionary(dictionary) {
    if (!dictionary || typeof dictionary !== 'object' || Array.isArray(dictionary) || !Object.keys(dictionary).length) {
        throw new Error('Invalid translation dictionary');
    }
    if (!Object.values(dictionary).some(validTranslation)) throw new Error('Translation dictionary has no usable values');
    for (const [key, value] of Object.entries(dictionary)) {
        if (!validTranslation(value)) console.warn(`Invalid translation value: ${key}`);
    }
    return dictionary;
}

const warnedKeys = new Set();
export function lookupTranslation(key, selected, fallback, first) {
    for (const dictionary of [selected, fallback, first]) {
        if (dictionary && Object.hasOwn(dictionary, key) && validTranslation(dictionary[key])) return dictionary[key];
    }
    if (!warnedKeys.has(key)) {
        warnedKeys.add(key);
        console.warn(`Missing translation: ${key}`);
    }
    return key;
}
