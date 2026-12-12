const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '../project/data.jsx'), 'utf8');
const entryId = '01010101-0101-4101-8101-010101010101';
const entry = {
  id: entryId,
  body: 'An entry',
  prompt_text: 'The original prompt',
  entry_date: '2026-12-10',
  daily_word_id: 'word-id',
  source: 'daily_word',
};

function journalFixture() {
  let session = { user: { id: 'first-account' }, access_token: 'fixture-token' };
  const initialSession = session;
  let started;
  let finish;
  let patch;
  let authorization;
  const requestStarted = new Promise(resolve => { started = resolve; });
  const response = new Promise(resolve => { finish = resolve; });
  const builder = {
    select() { return this; },
    eq() { return this; },
    order() { return this; },
    insert() { return this; },
    delete() { return this; },
    update(value) { patch = value; return this; },
    setHeader(name, value) { authorization = { name, value }; return this; },
    single() { started(); return response; },
    maybeSingle() { started(); return response; },
    then(onFulfilled, onRejected) { started(); return response.then(onFulfilled, onRejected); },
  };
  const window = {};
  vm.runInNewContext(source, {
    window, console,
    sb: {
      from(table) { assert.equal(table, 'reflections'); return builder; },
      auth: { async getSession() { return { data: { session } }; } },
    },
  });
  return {
    api: window,
    isCurrent: () => session === initialSession,
    requestStarted,
    switchAccount() { session = { user: { id: 'second-account' }, access_token: 'fixture-token-2' }; },
    respond(data) { finish({ data, error: null }); },
    get patch() { return patch; },
    get authorization() { return authorization; },
  };
}

for (const operation of ['load', 'save', 'delete']) {
  test(`discard a pending journal ${operation} after an account switch`, async () => {
    const fixture = journalFixture();
    const { api, isCurrent } = fixture;
    const input = { userId: 'first-account', isCurrent };
    const pending = operation === 'load'
      ? api.dbFetchJournalEntries(input.userId, isCurrent)
      : operation === 'save'
        ? api.dbSaveJournalEntry({ ...input, body: entry.body, promptText: entry.prompt_text })
        : api.dbDeleteJournalEntry({ ...input, id: entryId });
    await fixture.requestStarted;
    fixture.switchAccount();
    fixture.respond(operation === 'load' ? [entry] : entry);
    const result = await pending;
    if (operation === 'load') assert.equal(result, null);
    else assert.equal(result.ok, false);
  });
}

test('editing a journal entry keeps its prompt, date and Daily Word association', async () => {
  const fixture = journalFixture();
  const pending = fixture.api.dbSaveJournalEntry({
    userId: 'first-account',
    isCurrent: fixture.isCurrent,
    id: entryId,
    body: 'Revised entry',
    promptText: 'A different prompt',
    entryDate: '2027-01-01',
  });
  await fixture.requestStarted;
  assert.deepEqual(Object.keys(fixture.patch).sort(), ['body', 'updated_at']);
  assert.equal(fixture.patch.body, 'Revised entry');
  assert.deepEqual(fixture.authorization, { name: 'Authorization', value: 'Bearer fixture-token' });
  fixture.respond({ ...entry, ...fixture.patch });
  const result = await pending;
  assert.equal(result.ok, true);
  assert.equal(result.entry.q, entry.prompt_text);
  assert.equal(result.entry.date, entry.entry_date);
  assert.equal(result.entry.daily_word_id, entry.daily_word_id);
});

test('Journal only accepts a published question for the current stage and UTC week', async () => {
  const date = '2026-12-06';
  const current = { id: 'prompt', stage: 'engaged', question: 'The current question', week_start: '2026-11-30' };
  let response;
  const window = {};
  vm.runInNewContext(source, {
    window, console,
    sb: { async rpc(rpc, { p_date }) {
      assert.equal(rpc, 'get_weekly_prompt');
      assert.equal(p_date, date);
      return response;
    } },
  });
  for (const [rows, expected] of [
    [[current], current],
    [[{ ...current, stage: 'seeking' }], null],
    [[{ ...current, week_start: '2026-11-29' }], null],
    [[{ ...current, week_start: '2026-12-07' }], null],
    [[], null],
  ]) {
    response = { data: rows, error: null };
    assert.equal(await window.dbFetchWeeklyPrompt('engaged', date), expected);
  }
  response = { data: null, error: { code: 'PGRST202' } };
  assert.equal(await window.dbFetchWeeklyPrompt('engaged', date), null);
});
