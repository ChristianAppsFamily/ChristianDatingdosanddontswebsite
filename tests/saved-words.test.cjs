const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('import saved readings once and retain ambiguous or missing legacy references on the device', async () => {
  const user = { id: 'fixture-account' };
  const direct = { id: '01010101-0101-4101-8101-010101010101', date: '2026-01-01', reference: 'Psalm 46:10' };
  const unique = { id: '02020202-0202-4202-8202-020202020202', date: '2026-01-02', reference: 'Psalm 1:1' };
  const catalog = [direct, unique, { ...unique, id: 'another', reference: 'Psalm 46:10' }];
  const storage = new Map([
    ['saved', [direct.reference, unique.reference, 'Unmatched', 'Psalm 46:10–11']],
    ['saved-word-details', [direct]],
  ]);
  catalog.push({ ...unique, id: 'third', reference: 'Psalm 46:10–11' }, { ...unique, id: 'fourth', reference: 'Psalm 46:10–11' });

  const writes = [];
  const browser = {
    console,
    storageKey: (_, kind) => kind,
    loadJson: (key, fallback) => storage.get(key) ?? fallback,
    saveJson: (key, value) => {
      storage.set(key, value);
      return true;
    },
    sb: {
      from(table) {
        if (table === 'saved_words') return {
          async upsert(row, options) {
            assert.equal(options.ignoreDuplicates, true);
            writes.push(row.word_id);
            return { error: null };
          },
        };
        return { select: () => ({ eq: (key, value) => ({ limit: async limit => ({
          data: catalog.filter(row => row[key] === value).slice(0, limit), error: null,
        }) }) }) };
      },
    },
  };
  browser.window = browser;
  vm.runInNewContext(readFileSync(path.join(__dirname, '../project/data.jsx'), 'utf8'), browser);

  const result = await browser.migrateLocalSavedWords(user, [], () => true);
  assert.deepEqual(Array.from(result, word => word.id).sort(), [direct.id, unique.id]);
  assert.deepEqual(writes.sort(), [direct.id, unique.id]);
  assert.deepEqual(Array.from(browser.readLocalSavedWords(user), word => word.reference).sort(), ['Psalm 46:10–11', 'Unmatched']);

  // An empty cloud library after the completed import represents a later unsave.
  const afterUnsave = await browser.migrateLocalSavedWords(user, [], () => true);
  assert.equal(afterUnsave.length, 0);
  assert.equal(writes.length, 2);
});
