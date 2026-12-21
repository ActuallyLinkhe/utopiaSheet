export const TRAITS = [
    { id: 'agility', attribute: 'body', subtraits: ['speed', 'dexterity'] },
    { id: 'strength', attribute: 'body', subtraits: ['power', 'fortitude'] },
    { id: 'intellect', attribute: 'mind', subtraits: ['engineering', 'memory'] },
    { id: 'will', attribute: 'mind', subtraits: ['resolve', 'awareness'] },
    { id: 'display', attribute: 'soul', subtraits: ['portrayal', 'stunt'] },
    { id: 'charm', attribute: 'soul', subtraits: ['appeal', 'language'] }
];

export const SUBTRAIT_IDS = TRAITS.flatMap(trait => trait.subtraits.map(id => `subtrait-${id}`));
