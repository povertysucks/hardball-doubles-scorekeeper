import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('UX court marks the next server and selected box, with only second-hand and side-out status', async () => {
  const html = readFileSync(new URL('../ux-preview.html', import.meta.url), 'utf8');
  const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
    .replace("'./src/scoring.mjs'", JSON.stringify(new URL('../src/scoring.mjs', import.meta.url).href));
  const elements = new Map();
  let click, dialog;
  const element = () => ({ innerHTML: '', textContent: '', disabled: false, content: '', setAttribute() {} });
  const previousDocument = globalThis.document;
  const previousStorage = globalThis.localStorage;
  globalThis.document = {
    documentElement: { dataset: {} },
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, element());
      return elements.get(selector);
    },
    addEventListener(event, listener) { if (event === 'click') click = listener; },
    body: { append(d) { dialog = d; } },
    createElement() {
      const selectors = new Map();
      return {
        ...element(),
        querySelector(selector) {
          if (!selectors.has(selector)) selectors.set(selector, element());
          return selectors.get(selector);
        },
        addEventListener() {}, showModal() {}, close() {},
      };
    },
  };
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  try {
    await import('data:text/javascript;base64,' + Buffer.from(script).toString('base64'));
    const act = action => click({ target: { closest: () => ({ dataset: { do: action } }) } });
    const verify = (server, box, hand, away, home) => {
      const markup = elements.get('#board').innerHTML;
      assert.ok(markup.includes('aria-label="Current server: ' + server + '"'));
      assert.match(markup, new RegExp('class="box-letter"[^>]*>' + box[0] + '</text>'));
      assert.equal(markup.match(/class="court-status[^"]*"[^>]*>([^<]*)<\/div>/)?.[1], hand);
      assert.match(markup, /data-do="undo"[\s\S]*?class="court-status[^"]*"[\s\S]*?class="matrix"/);
      assert.doesNotMatch(markup, /class="announcement|Next server:|Incoming server:/);
      assert.equal((markup.match(/class="hardball-icon"/g)||[]).length, 1);
      const servingTeam = ['Blake','Alex'].includes(server) ? 'home' : 'away';
      const receivingTeam = servingTeam === 'home' ? 'away' : 'home';
      assert.match(markup, new RegExp('data-do="point-' + servingTeam + '" class="pad ' + servingTeam + ' is-serving"'));
      assert.match(markup, new RegExp('data-do="point-' + receivingTeam + '" class="pad ' + receivingTeam + ' is-receiving"'));
      assert.doesNotMatch(markup, /class="serve-tag|>SERVING</);
      assert.match(html, /\.pad\.is-receiving \.points\{opacity:\.65\}/);
      assert.ok(markup.includes('Award Away point; score ' + away));
      assert.ok(markup.includes('Award Home point; score ' + home));
    };
    act('opening-home');
    act('start-game');
    verify('Blake', 'Right', '', 0, 0);
    act('point-away');
    verify('Drew', 'Right', 'Side out · Choice', 1, 0);
    act('point-home');
    // Exact reported defect: second hand, 1–1, Casey serving from left.
    verify('Casey', 'Left', 'Second hand', 1, 1);
    act('point-away');
    verify('Casey', 'Right', 'Second hand', 2, 1);
    act('box-left');
    verify('Casey', 'Left', 'Second hand', 2, 1);
    act('server-away-1');
    dialog.querySelector('[data-confirm]').onclick();
    verify('Drew', 'Left', '', 2, 1);
    act('undo');
    verify('Casey', 'Left', 'Second hand', 1, 1);
    act('undo');
    verify('Drew', 'Right', 'Side out · Choice', 1, 0);
    act('box-left');
    verify('Drew', 'Left', 'Side out · Choice', 1, 0);
    act('point-away');
    verify('Drew', 'Right', '', 2, 0);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
