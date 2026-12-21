import test from 'node:test';
import assert from 'node:assert/strict';
import { NOTICE_KEY, showReworkNotice } from '../public/assets/scripts/main-rework-notice.js';

function mockDialog() {
    const dialog = new EventTarget();
    dialog.shown = false;
    dialog.showModal = () => { dialog.shown = true; };
    return dialog;
}

test('rework notice appears once and only writes its own dismissal key', () => {
    const data = new Map([['utopiaSheet.autosave', 'character']]);
    const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
    const dialog = mockDialog();
    assert.equal(showReworkNotice(dialog, storage), true);
    assert.equal(dialog.shown, true);
    assert.equal(data.has(NOTICE_KEY), false);
    dialog.dispatchEvent(new Event('close'));
    assert.equal(data.get(NOTICE_KEY), 'true');
    assert.equal(data.get('utopiaSheet.autosave'), 'character');
    assert.equal(showReworkNotice(mockDialog(), storage), false);
});

test('rework notice can be dismissed when storage is blocked', () => {
    const storage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
    const dialog = mockDialog();
    assert.equal(showReworkNotice(dialog, storage), true);
    assert.doesNotThrow(() => dialog.dispatchEvent(new Event('close')));
});
