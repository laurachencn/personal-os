const fs = require('fs');
const assert = require('assert');
const vm = require('vm');
const html = fs.readFileSync('demo/index.html', 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];

const store = Object.create(null);
function makeEl(id) {
  const el = {
    id: id || '', textContent: '', value: '',
    _children: [], _listeners: {},
    classList: { _s: new Set(), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, contains(c){return this._s.has(c);} },
    setAttribute(k,v){ this['attr_'+k] = v; },
    addEventListener(ev, fn){ (this._listeners[ev] = this._listeners[ev] || []).push(fn); },
    appendChild(c){ this._children.push(c); },
    fire(ev, arg){ (this._listeners[ev] || []).forEach(f => f(arg || {preventDefault(){}, key:''})); }
  };
  let _html = '';
  let _className = '';
  Object.defineProperty(el, 'className', {
    get(){ return _className; },
    set(v){ _className = v; el.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }
  });
  Object.defineProperty(el, 'innerHTML', {
    get(){ return _html; },
    set(v){ _html = v; if (v === '') el._children.length = 0; }
  });
  return el;
}
const els = Object.create(null);
['dateLabel','greeting','statDone','statPercent','statStreak','dimGrid','noteInput','noteAdd','noteList','resetBtn','toast'].forEach(id => { els[id] = makeEl(id); });

let confirmAnswer = true;
const sandbox = {
  console, setTimeout, clearTimeout, Date, Math, String, Number, Array, Object, JSON,
  window: {
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k,v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; }
    },
    confirm: () => confirmAnswer
  },
  document: { getElementById: id => els[id], createElement: () => makeEl() }
};
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);

let pass = 0;
function t(name, fn) { try { fn(); pass++; console.log('  PASS  ' + name); } catch(e) { console.log('  FAIL  ' + name + ' -> ' + e.message); process.exitCode = 1; } }

t('初始渲染 0/6 · 0% · 连续 0', () => {
  assert.strictEqual(els.statDone.textContent, '0/6');
  assert.strictEqual(els.statPercent.textContent, '0%');
  assert.strictEqual(els.statStreak.textContent, '0');
  assert.strictEqual(els.dimGrid._children.length, 6);
});
t('点「时间」→ 1/6 · 17% · 连续 1', () => {
  els.dimGrid._children[0].fire('click');
  assert.strictEqual(els.statDone.textContent, '1/6');
  assert.strictEqual(els.statPercent.textContent, '17%');
  assert.strictEqual(els.statStreak.textContent, '1');
  assert.ok(els.dimGrid._children[0].classList.contains('dim-done'));
});
t('再点「时间」→ 取消，回到 0/6（幂等切换）', () => {
  els.dimGrid._children[0].fire('click');
  assert.strictEqual(els.statDone.textContent, '0/6');
  assert.ok(!els.dimGrid._children[0].classList.contains('dim-done'));
});
t('点两维 → 2/6 · 33%', () => {
  els.dimGrid._children[0].fire('click');
  els.dimGrid._children[5].fire('click');
  assert.strictEqual(els.statDone.textContent, '2/6');
  assert.strictEqual(els.statPercent.textContent, '33%');
});
t('金句：输入并点记下 → 列表 1 条且已去空格', () => {
  els.noteInput.value = '  今天读了《掌控习惯》  ';
  els.noteAdd.fire('click');
  assert.strictEqual(els.noteInput.value, '');
  assert.strictEqual(els.noteList._children.length, 1);
  assert.strictEqual(els.noteList._children[0]._children[0].textContent, '今天读了《掌控习惯》');
});
t('金句：空白输入被拒绝，列表不变', () => {
  els.noteInput.value = '   ';
  els.noteAdd.fire('click');
  assert.strictEqual(els.noteList._children.length, 1);
});
t('删除确认取消 → 不删除', () => {
  confirmAnswer = false;
  els.noteList._children[0]._children[1].fire('click');
  assert.strictEqual(els.noteList._children.length, 1);
});
t('删除确认通过 → 列表回到空态', () => {
  confirmAnswer = true;
  els.noteList._children[0]._children[1].fire('click');
  assert.strictEqual(els.noteList._children.length, 1);
  assert.strictEqual(els.noteList._children[0].className, 'note-empty');
});
t('持久化：localStorage 有 daily 与 notes 两个 key', () => {
  assert.ok('personal-os-demo-daily' in store);
  assert.ok('personal-os-demo-notes' in store);
});
console.log('\nDEMO DOM TESTS: ' + pass + '/9');
