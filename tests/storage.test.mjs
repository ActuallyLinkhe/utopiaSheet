import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { migrateSheet, createAutosave, encodeSave, decodeSave, exportFilename, persistSave, BACKUP_KEY } from '../public/assets/scripts/main-storage.js';
import { normalizeCustom } from '../public/assets/scripts/main-races.js';
import { SUBTRAIT_IDS } from '../public/assets/scripts/main-traits.js';
const read = path => readFileSync(new URL(`../public/${path}`,import.meta.url),'utf8');
const races = JSON.parse(read('assets/data/races.json'));
const ids = new Set(races.map(r=>r.id));
const normalize = v => normalizeCustom(v,races.find(r=>r.id==='custom'));
const defaults = {race:'custom',notes:'','character-name':''};
for (const [tag] of read('index.html').matchAll(/<input\b[^>]*>/g)) {
    const id = tag.match(/id="([^"]+)"/)?.[1];
    if (!id || id==='file-input') continue;
    defaults[id] = tag.includes('type="checkbox"') ? false : tag.match(/\bvalue="([^"]*)"/)?.[1] ?? '';
}
const decode = data => decodeSave(data,defaults,ids,normalize);
const sample = decode({...defaults,race:'human','character-name':'Emera',notes:'Olá', 'subtrait-speed':{checked:true,raceGranted:false},'subtrait-power':{checked:true,raceGranted:true},customRace:{...normalize(null),customName:'Test'}});
const save = encodeSave(sample);
test('legacy migration and precedence', () => {
    assert.deepEqual(migrateSheet({raca:'2',charName:'old','character-name':'new'}).race,'human');
    assert.equal(migrateSheet({charName:'old','character-name':'new'})['character-name'],'new');
    assert.throws(()=>migrateSheet([]));
});
test('autosave coalesces and flushes', async () => {
    let count = 0; const save = createAutosave(()=>count++,10);
    save.schedule(); save.schedule(); save.flushPending(); save.flushPending();
    assert.equal(count,1); save.schedule(); save.schedule();
    await new Promise(resolve=>setTimeout(resolve,40)); assert.equal(count,2);
});
test('version 2 round trip preserves every editable field',()=>{
    assert.equal(save.version,2); assert.equal(save.format,'utopiaSheet');
    assert.deepEqual(decode(save),sample);
    assert.equal(save.character.subtraits.power.selected,false);
    assert.equal(save.character.subtraits.speed.selected,true);
    assert.equal(save.customRace.customName,'Test');
    assert.equal(Object.keys(save.character.subtraits).length,SUBTRAIT_IDS.length);
});
test('legacy migration and missing optional fields',()=>{
    const old=decode({raca:'2',charLvl:'12',charName:'Old',GiftVel:true,bonusvel:'3'});
    assert.equal(old.race,'human'); assert.equal(old['character-level'],12); assert.equal(old['subtrait-speed'].checked,true);
    assert.equal(old['subtrait-speed-value'],3); assert.equal(old.notes,'');
});
test('invalid saves rejected before mutation',()=>{
    for(const v of [null,{},[],{...save,version:1},{...save,version:3},{...save,character:{...save.character,race:'unknown'}},{...save,character:{...save.character,level:'bad'}},{...save,customRace:{}}]) assert.throws(()=>decode(v));
    assert.throws(()=>decode({...save,version:3}),/label.newersave/);
    assert.deepEqual(decode(save),sample);
});
test('backup rotation, migration and corrupt primary preservation',()=>{
    const map=new Map(); const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
    const key='utopiaSheet.autosave'; const legacy=JSON.stringify({raca:'2',charLvl:'10'}); map.set(key,legacy);
    persistSave(storage,key,save,decode); assert.equal(map.get(BACKUP_KEY),legacy);
    persistSave(storage,key,save,decode); assert.equal(map.get(BACKUP_KEY),legacy);
    const next=structuredClone(save); next.character.name='New'; persistSave(storage,key,next,decode);
    assert.deepEqual(JSON.parse(map.get(BACKUP_KEY)),save);
    map.set(key,'broken'); persistSave(storage,key,next,decode); assert.deepEqual(JSON.parse(map.get(BACKUP_KEY)),save);
    assert.deepEqual(decode(JSON.parse(map.get(BACKUP_KEY))),sample);
});
test('storage failure leaves primary intact',()=>{
    const previous=JSON.stringify(save); const storage={getItem:()=>previous,setItem:()=>{throw Error('quota')}};
    const next=structuredClone(save); next.character.name='Other'; assert.throws(()=>persistSave(storage,'primary',next,decode)); assert.equal(storage.getItem(),previous);
});
test('default character and filename sanitization',()=>{
    const reset=decode(defaults); assert.equal(reset.race,'custom'); assert.deepEqual(reset.customRace,normalize(null));
    assert.equal(exportFilename('John Smith'),'John Smith.json'); assert.equal(exportFilename(''),'character.json'); assert.equal(exportFilename('a/b'),'a_b.json'); assert.equal(exportFilename('CON'),'_CON.json');
});

test('duplicate custom race grants cannot masquerade as distinct grants', () => {
    const invalid = structuredClone(save);
    invalid.customRace.defaultSubtraits = ['subtrait-speed', 'subtrait-speed'];
    assert.throws(() => decode(invalid));
});

test('resource bonuses round trip and older version 2 saves default to zero', () => {
    const updated = encodeSave({...sample, 'shp-bonus': 4, 'stamina-bonus': 5, 'dhp-bonus': 6});
    assert.deepEqual(updated.character.resourceBonuses, {shp:4, stam:5, dhp:6});
    assert.equal(decode(updated)['stamina-bonus'], 5);
    delete updated.character.resourceBonuses;
    for (const id of ['shp-bonus','stamina-bonus','dhp-bonus']) assert.equal(decode(updated)[id], 0);
    updated.character.resourceBonuses = {shp:'invalid'};
    assert.throws(() => decode(updated));
});
