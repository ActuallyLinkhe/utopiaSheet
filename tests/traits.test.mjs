import test from 'node:test';
import assert from 'node:assert/strict';
import { grantedState } from '../public/assets/scripts/main-races.js';
test('racial grants preserve independent selections', () => {
    assert.deepEqual(grantedState(false,false,true),{checked:true,raceGranted:true});
    assert.deepEqual(grantedState(true,true,false),{checked:false,raceGranted:false});
    assert.deepEqual(grantedState(true,false,true),{checked:true,raceGranted:false});
    assert.deepEqual(grantedState(true,false,false),{checked:true,raceGranted:false});
});
