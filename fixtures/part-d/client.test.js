import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const code = await readFile(new URL('../../public/js/part-d.js', import.meta.url), 'utf8');
const id = n => n.toString(16).padStart(24, '0');
function element(properties = {}) {
  return Object.assign({ textContent: '', children: [], dataset: {}, handlers: {}, disabled: false,
    append(...nodes) { this.children.push(...nodes); }, replaceChildren(...nodes) { this.children = nodes; this.textContent = ''; },
    addEventListener(name, handler) { this.handlers[name] = handler; }, querySelector() { return null; },
    setAttribute(key, value) { this[key] = value; }, scrollIntoView() {}, focus() { this.focused = true; }
  }, properties);
}
async function boot({ selectors = {}, stored = [], fetchResult = { listings: [] }, fetchImpl } = {}) {
  const calls = []; let value = JSON.stringify(stored);
  const document = { querySelector: key => selectors[key] || null, querySelectorAll: () => [], createElement: () => element() };
  const localStorage = { getItem: () => value, setItem: (key, next) => { value = next; }, removeItem: () => { value = null; } };
  vm.runInNewContext(code, { document, localStorage, location: { assign() {} }, fetch: async (url, options) => { calls.push({ url, options }); return fetchImpl ? fetchImpl(url, options) : { ok: true, json: async () => fetchResult }; } });
  await new Promise(resolve => setImmediate(resolve));
  return { calls, stored: () => JSON.parse(value || '[]'), document };
}
test('client history deduplicates, bounds, preserves order/status, and clears without reload', async () => {
  const clear = element(), output = element(), error = element();
  const section = element({ querySelector: key => ({ '[data-clear-history]': clear, '[data-history-items]': output, '[data-history-error]': error })[key] });
  const setup = await boot({ selectors: { '[data-history]': section, '.listing-detail[data-listing-id]': element({ dataset: { listingId: id(3) } }) }, stored: [id(1), id(3), id(1), ...Array.from({ length: 30 }, (_, n) => id(n + 4))], fetchResult: { listings: [{ _id: id(3), title: '<img onerror=bad()>', price: '12.00', status: 'Sold' }] } });
  assert.equal(setup.stored().length, 20); assert.equal(new Set(setup.stored()).size, 20);
  assert.deepEqual(setup.stored().slice(0, 2), [id(3), id(1)]);
  assert.equal(output.children[0].children[0].textContent, '<img onerror=bad()>');
  assert.equal(output.children[0].children[1].textContent, '$12.00 · Sold');
  clear.handlers.click(); assert.deepEqual(setup.stored(), []); assert.equal(output.textContent, 'No recently viewed listings.');
});
test('clear cannot be undone by an in-flight history response', async () => {
  let finish;
  const clear = element(), output = element(), error = element();
  const section = element({ querySelector: key => ({ '[data-clear-history]': clear, '[data-history-items]': output, '[data-history-error]': error })[key] });
  await boot({ selectors: { '[data-history]': section }, stored: [id(1)], fetchImpl: () => new Promise(resolve => { finish = resolve; }) });
  clear.handlers.click(); finish({ ok: true, json: async () => ({ listings: [{ _id: id(1), title: 'Old' }] }) });
  await new Promise(resolve => setImmediate(resolve)); assert.equal(output.textContent, 'No recently viewed listings.');
});
test('client validates combined prices and blank/oversized messages before AJAX', async () => {
  const filterError = element(), min = element({ value: '50' }), max = element({ value: '10' });
  const filter = element({ elements: { min, max }, querySelector: () => filterError });
  const input = element({ value: '  ' }), messageError = element(), button = element();
  const form = element({ dataset: { threadId: id(1) }, elements: { text: input }, querySelector: key => key === 'button' ? button : messageError });
  const setup = await boot({ selectors: { '[data-browse-filters]': filter, '[data-message-form]': form } });
  let prevented = false;
  filter.handlers.submit({ preventDefault() { prevented = true; } });
  assert.ok(prevented); assert.match(filterError.textContent, /Minimum/);
  await form.handlers.submit({ preventDefault() {} }); input.value = 'x'.repeat(1001);
  await form.handlers.submit({ preventDefault() {} }); assert.equal(setup.calls.length, 0); assert.match(messageError.textContent, /1,000/);
});
test('AJAX messages use POST, insert user text safely, show server errors, and retain failed drafts', async () => {
  const input = element({ value: '<script>bad()</script>' }), error = element(), button = element(), log = element();
  const form = element({ dataset: { threadId: id(1) }, elements: { text: input }, querySelector: key => key === 'button' ? button : error });
  let fails = false;
  const setup = await boot({ selectors: { '[data-message-form]': form, '[data-message-list]': log }, fetchImpl: async () => ({ ok: !fails, json: async () => fails ? { error: 'Access denied' } : { message: { text: input.value, createdAt: '2026-12-09T00:00:00Z' } } }) });
  await form.handlers.submit({ preventDefault() {} });
  assert.equal(setup.calls[0].options.method, 'POST');
  assert.equal(log.children[0].children[3].textContent, '<script>bad()</script>'); assert.equal(input.value, '');
  fails = true; input.value = 'keep draft'; await form.handlers.submit({ preventDefault() {} });
  assert.equal(error.textContent, 'Access denied'); assert.equal(input.value, 'keep draft'); assert.equal(button.disabled, false);
});
