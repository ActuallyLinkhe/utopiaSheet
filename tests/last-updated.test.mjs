import test from 'node:test';
import assert from 'node:assert/strict';
import { formatLastUpdated, fetchLastUpdated } from '../public/assets/scripts/main-last-updated.js';

test('footer formats BRT dates and ordinal suffixes', () => {
    assert.equal(formatLastUpdated('2026-12-21T19:14:00Z'), 'December 21st, 2026 - 16:14 BRT');
    assert.equal(formatLastUpdated('2027-01-01T01:05:00Z'), 'December 31st, 2026 - 22:05 BRT');
    for (const [day, suffix] of [[1,'st'],[2,'nd'],[3,'rd'],[11,'th'],[12,'th'],[13,'th'],[22,'nd'],[23,'rd']]) {
        assert.equal(formatLastUpdated(`2026-12-${String(day).padStart(2,'0')}T03:00:00Z`), `December ${day}${suffix}, 2026 - 00:00 BRT`);
    }
    assert.throws(() => formatLastUpdated('invalid'));
});

test('footer requests latest sheet commit and handles invalid responses', async () => {
    const result = await fetchLastUpdated(async (url, options) => {
        assert.equal(url, 'https://api.github.com/repos/ActuallyLinkhe/utopiaSheet/commits?per_page=1');
        assert.equal(options.cache, 'no-store');
        return { ok: true, json: async () => [{ commit: { author: { date: '2020-01-01T00:00:00Z' }, committer: { date: '2026-12-21T19:14:00Z' } } }] };
    });
    assert.equal(result, 'December 21st, 2026 - 16:14 BRT');
    await assert.rejects(fetchLastUpdated(async () => ({ ok: false })));
    await assert.rejects(fetchLastUpdated(async () => ({ ok: true, json: async () => [] })));
});
