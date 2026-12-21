import { TRAITS, SUBTRAIT_IDS } from './main-traits.js?v=17';

const RESISTANCES = ['ice', 'shock', 'fire', 'physical', 'mind'];
export const CALCULATION_INPUT_IDS = new Set([
    'character-level', 'body-value', 'mind-value', 'soul-value', 'trait-bonus', 'shp-bonus', 'stamina-bonus', 'dhp-bonus',
    ...SUBTRAIT_IDS, ...SUBTRAIT_IDS.map(id => `${id}-value`),
    ...RESISTANCES.map(id => `${id}-resistance-bonus`)
]);

const numberValue = value => Number(value || 0);
export function signed(value) {
    return value > 0 ? `+${value}` : value < 0 ? `-${Math.abs(value)}` : '0';
}

export function calculate(values, checked = {}) {
    const n = id => numberValue(values[id]);
    const level = n('character-level');
    const result = {
        'remaining-points': level - (n('body-value') + n('mind-value') + n('soul-value')),
        'max-exp': level * 100,
        'max-shp': n('constitution-final') * n('body-value') + level + n('shp-bonus'),
        'max-stamina': n('effervescence-final') * n('mind-value') + level + n('stamina-bonus'),
        'max-dhp': n('endurance-final') * n('soul-value') + level + n('dhp-bonus'),
        'max-trait-value': 17 + level + n('trait-bonus'),
        'used-trait-value': SUBTRAIT_IDS.reduce((sum, id) => sum + n(`${id}-value`), 0)
    };
    for (const trait of TRAITS) {
        const total = trait.subtraits.reduce((sum, id) => sum + n(`subtrait-${id}-value`), 0);
        result[`trait-${trait.id}-value`] = total;
        result[`trait-${trait.id}-modifier`] = total - 4;
    }
    for (const id of SUBTRAIT_IDS) {
        const modifier = n(`${id}-value`) - 4;
        result[`${id}-modifier`] = checked[id] && modifier < 0 ? 0 : modifier;
    }
    for (const id of RESISTANCES) {
        result[`${id}-resistance-final`] = 1 + n(`${id}-resistance-bonus`);
    }
    return result;
}

export function setupCalculations(translate) {
    const byId = id => document.getElementById(id);
    const labels = { 'max-shp': 'label.maxshp', 'max-stamina': 'label.maxstam', 'max-dhp': 'label.maxdhp' };
    const inputs = [...CALCULATION_INPUT_IDS].map(id => [id, byId(id)]);
    const raceStats = ['constitution-final', 'effervescence-final', 'endurance-final'].map(id => [id, byId(id)]);
    return function recalculate() {
        const values = Object.fromEntries(inputs.map(([id, el]) => [id, el?.value]));
        const checked = Object.fromEntries(inputs.map(([id, el]) => [id, el?.checked]));
        for (const [id, el] of raceStats) values[id] = el?.textContent;
        for (const [id, value] of Object.entries(calculate(values, checked))) {
            const el = byId(id);
            if (el) el.textContent = labels[id] ? `${translate(labels[id])}: ${value}` : id.endsWith('-modifier') ? signed(value) : value;
        }
    };
}
