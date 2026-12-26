(() => {
'use strict';

const $ = (sel, el = document) => el.querySelector(sel);
const src = (id) => document.getElementById(id).textContent;

/** Створює елемент: h('p', {class: 'x', onclick: fn}, 'текст', вузол) */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const say = (msg) => { $('#live').textContent = msg; };

/** 1 завдання, 2 завдання, 5 завдань */
function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

// ================================================================ збереження

const KEY = 'lua-interactive-course';
const store = { solved: {}, quiz: {}, drafts: {}, theme: null, last: null, play: null };
let canSave = true;
try { Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { canSave = false; }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { canSave = false; }
}
save();

// ================================================================ розбір уроків

function parseCourse(text) {
  const chapters = [];
  let lesson = null;
  for (const line of text.split('\n')) {
    let m;
    if ((m = line.match(/^=== (\S.*)$/))) {
      chapters.push({ title: m[1], lessons: [] });
      lesson = null;
    } else if ((m = line.match(/^# ([\w-]+) \| (.+?) \| (.+)$/))) {
      lesson = { id: m[1], title: m[2], summary: m[3], chapter: chapters.at(-1), lines: [] };
      chapters.at(-1).lessons.push(lesson);
    } else if (lesson) lesson.lines.push(line);
  }
  for (const l of chapters.flatMap((c) => c.lessons)) {
    l.blocks = parseBlocks(l.lines);
    l.tasks = l.blocks.filter((b) => b.type === 'task');
    delete l.lines;
  }
  return chapters;
}

function parseBlocks(lines) {
  const blocks = [];
  let md = [];
  const flush = () => { if (md.join('').trim()) blocks.push({ type: 'md', text: md.join('\n') }); md = []; };
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^:::(quiz|task)\s*(.*)$/);
    if (!m) { md.push(lines[i]); continue; }
    flush();
    const body = [];
    while (++i < lines.length && lines[i] !== ':::') body.push(lines[i]);
    blocks.push(m[1] === 'quiz' ? parseQuiz(body) : parseTask(m[2], body));
  }
  flush();
  return blocks;
}

function parseQuiz(lines) {
  const q = { type: 'quiz', question: '', options: [], because: '' };
  for (const l of lines) {
    const rest = l.slice(2);
    if (l.startsWith('? ')) q.question = rest;
    else if (l.startsWith('+ ')) q.options.push({ text: rest, right: true });
    else if (l.startsWith('- ')) q.options.push({ text: rest });
    else if (l.startsWith('= ')) q.because = rest;
  }
  return q;
}

function parseTask(head, lines) {
  const [id, title, level] = head.split('|').map((s) => s.trim());
  const t = { type: 'task', id, title, level: +level, desc: [], start: [], hints: [], solution: [], tests: [] };
  let into = t.desc;
  for (const l of lines) {
    const m = l.match(/^@(start|hint|solution|tests)$/);
    if (!m) { into.push(l); continue; }
    if (m[1] === 'hint') { into = []; t.hints.push(into); } else into = t[m[1]];
  }
  t.desc = t.desc.join('\n');
  t.start = t.start.join('\n');
  t.solution = t.solution.join('\n').trimEnd();
  t.hints = t.hints.map((x) => x.join('\n').trim());
  t.tests = t.tests.map(compileTest).join('\n');
  return t;
}

const luaStr = (s) => '"' + s.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n') + '"';

/** Скорочений запис перевірок:  > вираз => очікуване   та   >out "текст" */
function compileTest(line) {
  if (line.startsWith('>out ')) return `__outcase(${line.slice(5)})`;
  if (!line.startsWith('> ')) return line;
  const at = line.lastIndexOf(' => ');
  const got = line.slice(2, at), want = line.slice(at + 4);
  return `__case(${luaStr(got + ' → ' + want)}, function() return ${got} end, function() return ${want} end)`;
}

const chapters = parseCourse(src('src-lessons'));
const lessons = chapters.flatMap((c) => c.lessons);
const allTasks = lessons.flatMap((l) => l.tasks);

// ================================================================ розмітка тексту

function inline(s) {
  return s.split(/(`[^`]+`)/).map((part) => {
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return `<code>${esc(part.slice(1, -1))}</code>`;
    return esc(part)
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(\S.*?)\*/g, '<em>$1</em>');
  }).join('');
}

function renderMd(text) {
  const out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const take = (re, strip) => {
      const got = [];
      while (i < lines.length && re.test(lines[i])) got.push(lines[i++].replace(strip, ''));
      return got;
    };
    if (l.startsWith('```')) {
      const info = l.slice(3).trim(), code = [];
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i]);
      i++;
      out.push(info.startsWith('lua') ? exampleCard(code.join('\n')) : h('pre', { class: 'plain', tabindex: 0 }, code.join('\n')));
    } else if (l.startsWith('## ')) { out.push(h('h2', { html: inline(l.slice(3)) })); i++; }
    else if (l.startsWith('> ')) out.push(h('aside', { class: 'note' }, h('p', { html: inline(take(/^> /, '> ').join(' ')) })));
    else if (/^- /.test(l)) out.push(h('ul', null, take(/^- /, '- ').map((x) => h('li', { html: inline(x) }))));
    else if (/^\d+\. /.test(l)) out.push(h('ol', null, take(/^\d+\. /, /^\d+\. /).map((x) => h('li', { html: inline(x) }))));
    else out.push(h('p', { html: inline(take(/^(?!```|## |> |- |\d+\. )\S/, '').join(' ')) }));
  }
  return out;
}

// ================================================================ місяць

/** Освітлена частина диска: f = 0 — молодик, f = 1 — повня. */
function moonPath(r, f) {
  const rx = Math.abs(1 - 2 * f) * r;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${f < 0.5 ? 0 : 1} 0 ${-r}Z`;
}
function moon(size, f, craters) {
  const spots = craters
    ? '<g fill="#000" opacity=".1"><circle cx="-7" cy="-6" r="5"/><circle cx="6" cy="-10" r="2.6"/><circle cx="8" cy="3" r="4"/><circle cx="-4" cy="9" r="3.2"/><circle cx="-12" cy="4" r="2"/><circle cx="3" cy="13" r="1.6"/></g>'
    : '';
  const t = document.createElement('template');
  t.innerHTML = `<svg width="${size}" height="${size}" viewBox="-20 -20 40 40" aria-hidden="true"><circle class="moon-bg" r="19"/><path class="moon-lit"/>${spots}</svg>`;
  const svg = t.content.firstChild;
  const path = $('.moon-lit', svg);
  let now = f;
  const draw = (x) => path.setAttribute('d', x <= 0 ? '' : moonPath(19, Math.min(1, x)));
  draw(f);
  svg.setPhase = (to) => {
    const from = now, t0 = performance.now();
    now = to;
    if (from === to) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(to);
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 700);
      draw(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  return svg;
}
const solvedIn = (tasks) => tasks.filter((t) => store.solved[t.id]).length;
const phaseOf = (tasks) => solvedIn(tasks) / tasks.length;

// ================================================================ виконання Lua

const TIME_LIMIT = 5000;
const runner = (() => {
  let worker = null, url = null, job = null, seq = 0;

  function spawn() {
    url ||= URL.createObjectURL(new Blob([src('src-wasmoon'), '\n;\n', src('src-worker')], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = ({ data }) => {
      if (data.type === 'fatal' && (!data.id || data.id === job?.id)) return finish({ kind: 'engine', message: data.message });
      if (!job || data.id !== job.id) return;
      if (data.type === 'start') job.timer = setTimeout(() => { kill(); finish({ kind: 'timeout' }); }, TIME_LIMIT);
      else if (data.type === 'out') { job.output += data.text; job.onOut?.(data.text); }
      else if (data.type === 'test') job.tests.push(data);
      else if (data.type === 'done') { job.ms = data.ms; finish(data.error); }
    };
    worker.onerror = (e) => { kill(); finish({ kind: 'engine', message: e.message || 'не вдалося запустити потік' }); };
    worker.postMessage({ type: 'init', wasm: src('src-wasm'), preludeSrc: src('src-prelude') });
  }
  function kill() { worker?.terminate(); worker = null; }
  function finish(error) {
    if (!job) return;
    const j = job;
    job = null;
    clearTimeout(j.timer);
    j.resolve({ error: error || null, output: j.output, tests: j.tests, ms: j.ms });
  }
  return {
    warm() { if (!worker) spawn(); },
    run({ code, tests, onOut }) {
      if (job) { kill(); finish({ kind: 'stopped' }); }
      if (!worker) spawn();
      return new Promise((resolve) => {
        job = { id: ++seq, resolve, onOut, output: '', tests: [] };
        worker.postMessage({ type: 'run', id: job.id, code, tests: tests || '' });
      });
    },
  };
})();

// ================================================================ пояснення помилок

const TYPES = { nil: 'nil', number: 'число', string: 'рядок', boolean: 'логічне значення', table: 'таблиця', function: 'функція', 'no value': 'нічого' };
const ty = (t) => TYPES[t] || t;

const RULES = [
  [/attempt to call a nil value \((?:global|local|upvalue|constant) '(.+?)'\)/, (m) => `Викликано \`${m[1]}\`, але під цим іменем нічого немає. Перевір, чи функцію оголошено (і чи вище за виклик), і чи збігається назва до літери.`],
  [/attempt to call a nil value \((?:method|field) '(.+?)'\)/, (m) => `У цієї таблиці чи рядка немає функції \`${m[1]}\`. Перевір назву.`],
  [/attempt to call an? (\w+) value/, (m) => `Після значення стоять дужки виклику, але це ${ty(m[1])}, а не функція.`],
  [/attempt to index a (\w+) value \((?:local) 'self'\)/, () => 'Усередині методу `self` — не об’єкт. Найімовірніше, метод викликано через крапку замість двокрапки.'],
  [/attempt to index an? (\w+) value(?: \(\w+ '(.+?)'\))?/, (m) => `Спроба взяти поле ${m[2] ? `з \`${m[2]}\`` : 'зі значення'}, але там ${ty(m[1])}, а не таблиця.`],
  [/attempt to perform arithmetic on a nil value(?: \(\w+ '(.+?)'\))?/, (m) => `У обчисленні бере участь ${m[1] ? `\`${m[1]}\`, а там ` : ''}nil. Перевір, чи змінній присвоєно значення і чи немає одруку в імені.`],
  [/attempt to perform arithmetic on a (\w+) value/, (m) => `Арифметика працює лише з числами, а тут ${ty(m[1])}.`],
  [/attempt to concatenate a (\w+) value(?: \(\w+ '(.+?)'\))?/, (m) => `Оператор \`..\` склеює лише рядки й числа, а ${m[2] ? `\`${m[2]}\` — це` : 'тут'} ${ty(m[1])}. Можливо, знадобиться \`tostring(...)\`.`],
  [/attempt to compare two (\w+) values/, (m) => `Такі значення (${ty(m[1])}) не можна порівнювати через \`<\` чи \`>\`.`],
  [/attempt to compare (\w+) with (\w+)/, (m) => `Порівнюються різні типи: ${ty(m[1])} і ${ty(m[2])}. Можливо, потрібен \`tonumber\` або значення не задано.`],
  [/attempt to get length of a (\w+) value/, (m) => `Оператор \`#\` працює з рядками й таблицями, а тут ${ty(m[1])}.`],
  [/unfinished string/, () => 'Рядок не закрито: бракує лапок наприкінці.'],
  [/unfinished long (string|comment)/, () => 'Відкрито `[[`, але немає `]]`.'],
  [/'(\w+)' expected \(to close '(\w+)' at line (\d+)\)/, (m) => `Блок \`${m[2]}\` з рядка ${m[3]} не закрито: бракує \`${m[1]}\`.`],
  [/'end' expected/, () => 'Бракує `end`. Його потребує кожен `if`, `for`, `while` і `function`.'],
  [/'<?eof>?' expected near 'end'/, () => 'Зайвий `end`: блоків відкрито менше, ніж закрито.'],
  [/'?<eof>'? expected near/, () => 'Lua вже завершила програму, а далі ще є код. Перевір, чи немає зайвого `end` або `return` посередині.'],
  [/'then' expected/, () => 'Після умови в `if` та `elseif` потрібне слово `then`. А для порівняння пишуть `==`, не `=`.'],
  [/'do' expected/, () => 'Після заголовка циклу `for` чи `while` потрібне слово `do`.'],
  [/'\)' expected/, () => 'Не закрито круглу дужку або між аргументами бракує коми.'],
  [/'}' expected/, () => 'Не закрито фігурну дужку або між елементами таблиці бракує коми.'],
  [/unexpected symbol near '<\\\d+>'/, () => 'Тут символ, якого Lua не розуміє поза лапками. Імена пишуть латиницею, а текст беруть у лапки. Перевір і самі лапки: потрібні прямі `"`.'],
  [/unexpected symbol near '?<eof>'?/, () => 'Код обірвався: після останнього рядка чогось бракує, наприклад значення після `=`.'],
  [/unexpected symbol near '(.+?)'/, (m) => `Lua не очікувала тут \`${m[1]}\`. Часто причина трохи раніше: пропущене значення, кома або дужка.`],
  [/syntax error near/, () => 'Рядок не схожий на команду. Команда — це присвоєння (`x = 1`) або виклик функції (`f()`).'],
  [/malformed number/, () => 'Число записано неправильно. Ім’я змінної не може починатися з цифри.'],
  [/stack overflow/, () => 'Функція викликає сама себе без кінця. Потрібна умова, за якої вона зупиниться.'],
  [/invalid order function for sorting/, () => 'Функція порівняння суперечить сама собі. Використовуй строге `<` або `>`, без `=`.'],
  [/bad argument #(\d+) to '(.+?)' \((.+?) expected, got (.+?)\)/, (m) => `Аргумент № ${m[1]} функції \`${m[2]}\` має неправильний тип: потрібен ${ty(m[3])}, отримано ${ty(m[4])}.`],
  [/number has no integer representation/, () => 'Тут потрібне ціле число, а передано дробове. Допоможе `//` або `math.floor`.'],
  [/bad 'for' (\w+)|'for' \w+ (?:value )?must be a number/, () => 'Межі та крок циклу `for` мають бути числами. Перевір, чи всі вони задані.'],
  [/attempt to \w+ a '(\w+)' with a '(\w+)'/, (m) => `Арифметика між такими типами неможлива: ${ty(m[1])} і ${ty(m[2])}. Щоб склеїти текст, використай \`..\`.`],
  [/attempt to yield from outside a coroutine/, () => '`coroutine.yield` можна викликати лише всередині корутини.'],
  [/cannot resume dead coroutine/, () => 'Ця корутина вже завершилась, продовжити її не можна.'],
  [/module '(.+?)' not found/, (m) => `Модуля \`${m[1]}\` немає. Перевір назву в \`require\` та \`package.preload\`.`],
  [/no visible label '(.+?)'/, (m) => `Мітки \`::${m[1]}::\` немає в цьому блоці.`],
];

/** Розбирає повідомлення Lua: номер рядка, текст, пояснення. */
function explain(message, code = '') {
  const total = code.split('\n').length;
  const m = message.match(/^(?:main|tests):(\d+): ([\s\S]*)$/);
  const text = m ? m[2] : message;
  const line = m && message.startsWith('main') && +m[1] <= total ? +m[1] : null;
  const codeLine = line ? code.split('\n')[line - 1].replace(/"[^"]*"|'[^']*'|--.*/g, '') : '';
  let why = '';
  if (/ near /.test(text)) {
    if (codeLine.includes('!=')) why = 'У Lua «не дорівнює» пишуть як `~=`, а не `!=`.';
    else if (/[+\-*/]=|\+\+/.test(codeLine)) why = 'У Lua немає `+=` чи `++`. Пиши повністю: `x = x + 1`.';
    else if (/\belse if\b/.test(codeLine)) why = 'Перевір `else if`: у Lua це одне слово `elseif`, інакше потрібен ще один `end`.';
  }
  if (!why) for (const [re, fn] of RULES) {
    const hit = text.match(re);
    if (hit) { why = fn(hit); break; }
  }
  return { line, text, why };
}

function errorView(error, code, editor) {
  if (error.kind === 'timeout') {
    return h('div', { class: 'err' }, h('p', { class: 'msg' }, `Програму зупинено: вона працювала понад ${TIME_LIMIT / 1000} секунд`),
      h('p', { class: 'why' }, 'Найімовірніше, цикл не може закінчитися. Перевір, чи змінюється всередині те, від чого залежить його умова.'));
  }
  if (/Content Security Policy|unsafe-eval/i.test(error.message || '') && error.kind === 'engine') {
    return h('div', { class: 'err' }, h('p', { class: 'msg' }, 'Це вікно не дозволяє запускати WebAssembly'),
      h('p', { class: 'why' }, 'Lua тут не працюватиме. Відкрий файл index.html у звичайному браузері: Firefox, Chrome, Edge чи Safari.'));
  }
  if (error.kind === 'engine' || error.kind === 'internal') {
    return h('div', { class: 'err' }, h('p', { class: 'msg' }, error.message), h('p', { class: 'why' }, 'Це збій самого курсу, а не твого коду. Онови сторінку; код завдань збережено.'));
  }
  if (error.kind === 'append') {
    return h('div', { class: 'err' }, h('p', { class: 'msg' }, 'Перевірку не вдалося під’єднати до програми'),
      h('p', { class: 'why', html: inline('Прибери `return` в кінці програми, поза функціями: після нього Lua не дозволяє іншого коду.') }));
  }
  const e = explain(error.message, code);
  if (e.line) editor?.markError(e.line);
  return h('div', { class: 'err' },
    h('p', { class: 'msg' }, (e.line ? `Рядок ${e.line}: ` : '') + e.text),
    e.why && h('p', { class: 'why', html: inline(e.why) }));
}

// ================================================================ редактор

const KEYWORDS = new Set('and break do else elseif end for function goto if in local not or repeat return then until while'.split(' '));
const TOKEN = /(--\[(=*)\[[\s\S]*?(?:\]\2\]|$)|--[^\n]*)|(\[(=*)\[[\s\S]*?(?:\]\4\]|$)|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?)|(\b0[xX][\da-fA-F]+|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([A-Za-z_]\w*)/g;

function highlight(code) {
  let html = '', at = 0;
  for (const m of code.matchAll(TOKEN)) {
    html += esc(code.slice(at, m.index));
    at = m.index + m[0].length;
    let cls = '';
    if (m[1]) cls = 'c';
    else if (m[3]) cls = 's';
    else if (m[5]) cls = 'n';
    else if (KEYWORDS.has(m[0])) cls = 'k';
    else if (m[0] === 'true' || m[0] === 'false' || m[0] === 'nil') cls = 'n';
    else if (/^\s*[({"[]/.test(code.slice(at, at + 3)) && code[at] === '(') cls = 'f';
    html += cls ? `<span class="${cls}">${esc(m[0])}</span>` : esc(m[0]);
  }
  return html + esc(code.slice(at));
}

const OPENS = /(\b(then|do|else|repeat)|[{(]|\bfunction\b[^()]*\([^()]*\))\s*(--.*)?$/;

function createEditor({ value, label, onRun, onInput }) {
  const pre = h('pre', { 'aria-hidden': 'true' });
  const area = h('textarea', {
    spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off',
    'aria-label': `${label}. Tab робить відступ, Esc і потім Tab переходить далі`,
  });
  const gutter = h('div', { class: 'gutter', 'aria-hidden': 'true' });
  const el = h('div', { class: 'ed' }, gutter, h('div', { class: 'ed-scroll' }, h('div', { class: 'ed-stack' }, pre, area)));
  let bad = null, leaving = false;

  function paint() {
    pre.innerHTML = highlight(area.value) + '\n';
    const n = area.value.split('\n').length;
    gutter.innerHTML = Array.from({ length: n }, (_, i) => `<span${i + 1 === bad ? ' class="bad"' : ''}>${i + 1}</span>`).join('');
  }
  function insert(text) {
    // execCommand зберігає історію скасування (Ctrl+Z)
    if (!document.execCommand('insertText', false, text)) {
      area.setRangeText(text, area.selectionStart, area.selectionEnd, 'end');
      area.dispatchEvent(new Event('input'));
    }
  }
  /** Застосовує fn до кожного виділеного рядка. */
  function eachLine(fn) {
    const v = area.value, a = area.selectionStart, b = area.selectionEnd;
    const from = v.lastIndexOf('\n', a - 1) + 1;
    let to = v.indexOf('\n', b > a && v[b - 1] === '\n' ? b - 1 : b);
    if (to < 0) to = v.length;
    const lines = v.slice(from, to).split('\n');
    const changed = fn(lines).join('\n');
    area.setSelectionRange(from, to);
    insert(changed);
    if (lines.length > 1) area.setSelectionRange(from, from + changed.length);
    else {
      const pos = Math.max(from, a + changed.length - (to - from));
      area.setSelectionRange(pos, pos);
    }
  }

  area.addEventListener('input', () => { bad = null; paint(); onInput?.(area.value); });
  area.addEventListener('blur', () => { leaving = false; });
  area.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const { selectionStart: a, selectionEnd: b, value: v } = area;
    if (e.key === 'Escape') { leaving = true; return; }
    if (e.key === 'Enter' && mod) { e.preventDefault(); onRun(); return; }
    if (mod && (e.code === 'Slash' || e.key === '/')) {
      e.preventDefault();
      eachLine((ls) => {
        const off = ls.every((l) => !l.trim() || /^\s*--/.test(l));
        return ls.map((l) => (!l.trim() ? l : off ? l.replace(/^(\s*)-- ?/, '$1') : l.replace(/^(\s*)/, '$1-- ')));
      });
      return;
    }
    if (e.key === 'Tab' && !leaving && !mod) {
      e.preventDefault();
      if (e.shiftKey) eachLine((ls) => ls.map((l) => l.replace(/^ {1,2}/, '')));
      else if (v.slice(a, b).includes('\n')) eachLine((ls) => ls.map((l) => (l ? '  ' + l : l)));
      else insert('  ');
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      const line = v.slice(v.lastIndexOf('\n', a - 1) + 1, a);
      insert('\n' + line.match(/^\s*/)[0] + (OPENS.test(line) ? '  ' : ''));
      return;
    }
    if (e.key === 'Backspace' && a === b && !mod) {
      const line = v.slice(v.lastIndexOf('\n', a - 1) + 1, a);
      if (line.length >= 2 && /^ +$/.test(line) && line.length % 2 === 0) {
        e.preventDefault();
        area.setSelectionRange(a - 2, a);
        document.execCommand('delete');
      }
    }
    if (e.key !== 'Shift' && e.key !== 'Tab') leaving = false;
  });

  area.value = value;
  paint();
  return {
    el,
    get value() { return area.value; },
    set value(v) { area.value = v; bad = null; paint(); },
    markError(line) { bad = line; paint(); },
    clearError() { bad = null; paint(); },
  };
}

// ================================================================ приклад, пісочниця, питання

/** Область результату: консоль, помилка, перевірки. */
function createResult() {
  const el = h('div', { class: 'result', hidden: true });
  const out = h('pre', { class: 'console', tabindex: 0, 'aria-label': 'Консоль' });
  return {
    el,
    begin() { el.hidden = false; out.textContent = ''; el.replaceChildren(out); },
    write(t) { out.append(t); out.scrollTop = out.scrollHeight; },
    add(...nodes) { el.append(...nodes.filter(Boolean)); },
    clear() { el.hidden = true; el.replaceChildren(); },
  };
}

function exampleCard(code, opts = {}) {
  const result = createResult();
  const runBtn = h('button', { class: 'btn main', type: 'button', onclick: () => run() }, 'Запустити');
  const resetBtn = h('button', {
    class: 'btn quiet', type: 'button', hidden: !opts.onInput,
    onclick: () => { editor.value = code; opts.onInput?.(code); resetBtn.hidden = !opts.onInput; result.clear(); },
  }, 'Скинути');
  const editor = createEditor({
    value: opts.value ?? code, label: 'Приклад коду', onRun: () => run(),
    onInput: (v) => { resetBtn.hidden = false; opts.onInput?.(v); },
  });
  async function run() {
    const source = editor.value;
    runBtn.disabled = true;
    editor.clearError();
    result.begin();
    const r = await runner.run({ code: source, onOut: result.write });
    runBtn.disabled = false;
    if (r.error?.kind === 'stopped') return;
    if (r.error) result.add(errorView(r.error, source, editor));
    else if (!r.output) result.add(h('p', { class: 'empty' }, 'Програма виконалась, але нічого не вивела.'));
    say(r.error ? 'Помилка у програмі' : 'Програму виконано');
  }
  return h('div', { class: 'box' }, editor.el,
    h('div', { class: 'bar' }, runBtn, resetBtn, h('span', { class: 'kbd' }, 'Ctrl+Enter')), result.el);
}

function quizCard(q, key) {
  const because = h('p', { class: 'because', html: inline(q.because), hidden: true });
  const buttons = q.options.map((o, i) => h('button', { type: 'button', onclick: () => pick(i), html: `<span>${inline(o.text)}</span>` }));
  function pick(i, silent) {
    const right = q.options[i].right;
    buttons[i].classList.add(right ? 'right' : 'wrong');
    if (!right) { buttons[i].disabled = true; if (!silent) say('Неправильно, спробуй ще'); return; }
    buttons.forEach((b) => { b.disabled = true; });
    because.hidden = false;
    if (!silent) { store.quiz[key] = 1; save(); say('Правильно'); }
  }
  if (store.quiz[key]) pick(q.options.findIndex((o) => o.right), true);
  return h('div', { class: 'quiz' }, h('fieldset', null, h('legend', { html: inline(q.question) }), buttons), because);
}

// ================================================================ завдання

const LEVELS = ['', 'розминка', 'треба подумати', 'виклик'];

function taskCard(task, onSolved) {
  const result = createResult();
  const help = h('div');
  const state = h('span', { class: 'state', hidden: !store.solved[task.id] }, '✓ Розв’язано');
  let shown = 0, timer;

  const checkBtn = h('button', { class: 'btn main', type: 'button', onclick: () => check() }, 'Перевірити');
  const hintBtn = h('button', { class: 'btn', type: 'button', onclick: nextHint });
  const solBtn = h('button', { class: 'btn', type: 'button', 'aria-expanded': 'false', onclick: toggleSolution }, 'Розв’язок');
  const resetBtn = h('button', { class: 'btn quiet', type: 'button', onclick: reset, hidden: store.drafts[task.id] == null }, 'Почати спочатку');
  const hintList = h('ol');
  const hintBox = h('div', { class: 'help' }, h('h4', null, 'Підказки'), hintList);
  const solBox = h('div', { class: 'help' }, h('h4', null, 'Один з можливих розв’язків'),
    h('pre', { tabindex: 0, html: highlight(task.solution) }));

  const editor = createEditor({
    value: store.drafts[task.id] ?? task.start,
    label: `Код завдання «${task.title}»`,
    onRun: () => check(),
    onInput: (v) => {
      resetBtn.hidden = false;
      store.drafts[task.id] = v;
      clearTimeout(timer);
      timer = setTimeout(save, 300);
    },
  });

  function labelHint() {
    hintBtn.textContent = `Підказка ${Math.min(shown + 1, task.hints.length)} з ${task.hints.length}`;
    hintBtn.disabled = shown >= task.hints.length;
    if (hintBtn.disabled) hintBtn.textContent = 'Підказок більше немає';
  }
  function nextHint() {
    if (!shown) help.prepend(hintBox);
    hintList.append(h('li', { html: inline(task.hints[shown++]) }));
    labelHint();
    say('Підказку додано');
  }
  function toggleSolution() {
    const open = !solBox.isConnected;
    if (open) help.append(solBox); else solBox.remove();
    solBtn.setAttribute('aria-expanded', open);
    solBtn.textContent = open ? 'Сховати розв’язок' : 'Розв’язок';
  }
  function reset() {
    if (!confirm('Замінити твій код початковим?')) return;
    delete store.drafts[task.id];
    save();
    editor.value = task.start;
    resetBtn.hidden = true;
    result.clear();
  }
  function testRow(t, code) {
    const isCode = t.name.includes(' → ') && /[(=#.]|^\w+ →/.test(t.name);
    let why = t.msg;
    if (t.crashed) {
      const e = explain(t.msg, code);
      why = (e.line ? `Рядок ${e.line}: ` : '') + e.text + (e.why ? `. ${e.why}` : '');
    }
    return h('li', { class: t.ok ? 'pass' : 'fail' },
      h('span', { class: 'mark', 'aria-label': t.ok ? 'пройдено' : 'не пройдено' }, t.ok ? '✓' : '✗'),
      h('span', { class: 'name' + (isCode ? ' code' : '') }, t.name),
      !t.ok && h('p', { class: 'why', html: t.crashed ? inline(why) : esc(why) }));
  }
  async function check() {
    const source = editor.value;
    checkBtn.disabled = true;
    editor.clearError();
    result.begin();
    const r = await runner.run({ code: source, tests: task.tests, onOut: result.write });
    checkBtn.disabled = false;
    if (r.error?.kind === 'stopped') return;
    const passed = r.tests.filter((t) => t.ok).length;
    const good = !r.error && r.tests.length > 0 && passed === r.tests.length;
    if (r.error) result.add(errorView(r.error, source, editor));
    if (good) {
      result.add(h('p', { class: 'verdict good' }, 'Усі перевірки пройдено'));
      if (!store.solved[task.id]) { store.solved[task.id] = 1; save(); state.hidden = false; onSolved(); }
    } else if (r.tests.length) {
      result.add(h('p', { class: 'verdict part' }, `Пройдено ${passed} з ${r.tests.length}`));
    }
    if (r.tests.length) result.add(h('ul', { class: 'tests' }, r.tests.map((t) => testRow(t, source))));
    say(good ? 'Усі перевірки пройдено' : r.error ? 'Помилка у програмі' : `Пройдено ${passed} з ${r.tests.length} перевірок`);
  }

  labelHint();
  return h('section', { class: 'task', id: task.id, 'aria-label': `Завдання: ${task.title}` },
    h('header', null, h('h3', null, task.title), h('span', { class: 'level' }, LEVELS[task.level]), state),
    renderMd(task.desc),
    h('div', { class: 'box' }, editor.el,
      h('div', { class: 'bar' }, checkBtn, hintBtn, solBtn, resetBtn, h('span', { class: 'kbd' }, 'Ctrl+Enter')),
      result.el, help));
}

// ================================================================ сторінки

const countText = (tasks) => `${solvedIn(tasks)} з ${tasks.length}`;

function lessonPage(lesson) {
  const i = lessons.indexOf(lesson), prev = lessons[i - 1], next = lessons[i + 1];
  store.last = lesson.id;
  save();
  const big = moon(56, phaseOf(lesson.tasks));
  const count = h('span', null, countText(lesson.tasks));
  const onSolved = () => {
    big.setPhase(phaseOf(lesson.tasks));
    count.textContent = countText(lesson.tasks);
    sideMoons.get(lesson.id)?.setPhase(phaseOf(lesson.tasks));
    updateSideCount();
  };
  let q = 0;
  return h('article', { class: 'col' },
    h('header', { class: 'lesson-head' },
      h('p', { class: 'where' }, `${lesson.chapter.title}, урок ${i + 1} з ${lessons.length}`),
      h('h1', null, lesson.title),
      h('p', { class: 'sum' }, lesson.summary),
      h('div', { class: 'phase', role: 'group', 'aria-label': 'Розв’язано завдань' }, big, count)),
    h('div', { class: 'prose' }, lesson.blocks.map((b) =>
      b.type === 'md' ? renderMd(b.text)
        : b.type === 'quiz' ? quizCard(b, `${lesson.id}/${q++}`)
        : taskCard(b, onSolved))),
    h('nav', { class: 'pager', 'aria-label': 'Сусідні уроки' },
      prev && h('a', { href: `#/${prev.id}` }, h('small', null, 'Назад'), prev.title),
      next ? h('a', { class: 'next', href: `#/${next.id}` }, h('small', null, 'Далі'), next.title)
        : h('a', { class: 'next', href: '#/' }, h('small', null, 'Кінець курсу'), 'До змісту')));
}

function homePage() {
  const done = solvedIn(allTasks);
  const started = store.last && lessons.some((l) => l.id === store.last);
  const target = started ? lessons.find((l) => l.id === store.last) : lessons[0];
  return h('div', { class: 'col home' },
    h('section', { class: 'hero' },
      h('div', null,
        h('h1', null, 'Lua з нуля до власних проєктів'),
        h('p', null, 'Короткі пояснення, приклади, які можна змінювати, і завдання з автоматичною перевіркою. Кожен розв’язок наближає повню.'),
        h('a', { class: 'btn main', href: `#/${target.id}` }, started ? `Продовжити: ${target.title}` : 'Почати перший урок')),
      h('figure', null, moon(168, done / allTasks.length, true),
        h('figcaption', null, `${done} з ${allTasks.length} ${plural(allTasks.length, 'завдання', 'завдань', 'завдань')}`))),
    chapters.map((c) => [
      h('h2', null, c.title),
      h('ul', { class: 'rows' }, c.lessons.map((l) => h('li', null,
        h('a', { href: `#/${l.id}` }, moon(26, phaseOf(l.tasks)),
          h('span', null, h('b', null, l.title), h('span', { class: 'd' }, l.summary)),
          h('span', { class: 'cnt', 'aria-label': `розв’язано ${countText(l.tasks)}` }, countText(l.tasks))))))]),
    h('footer', null,
      h('p', null, canSave ? 'Прогрес і код зберігаються в цьому браузері.' : 'Браузер не дозволяє зберігати дані, тож прогрес зникне після закриття сторінки.'),
      h('p', { html: inline('Код виконує справжня Lua 5.4 завдяки [wasmoon](https://github.com/ceifa/wasmoon) (© Gabriel Francisco, ліцензія MIT). Шрифти Onest та JetBrains Mono — ліцензія OFL 1.1.') }),
      h('button', { class: 'btn quiet', type: 'button', onclick: wipe }, 'Стерти весь прогрес')));
}

function wipe() {
  if (!confirm('Стерти всі розв’язки та прогрес? Скасувати це не можна.')) return;
  Object.assign(store, { solved: {}, quiz: {}, drafts: {}, last: null });
  save();
  buildSidebar();
  route();
}

const PLAY = `-- Пісочниця: пиши що завгодно, код збережеться

for i = 1, 5 do
  print(("  "):rep(5 - i) .. ("* "):rep(2 * i - 1))
end
`;

function playPage() {
  let timer;
  return h('div', { class: 'col' },
    h('header', { class: 'lesson-head' }, h('h1', null, 'Пісочниця'), h('p', { class: 'sum' }, 'Місце для власних експериментів без перевірок.')),
    exampleCard(PLAY, { value: store.play ?? PLAY, onInput: (v) => { store.play = v; clearTimeout(timer); timer = setTimeout(save, 300); } }));
}

function cheatPage() {
  const sections = src('src-cheatsheet').trim().split(/^(?=## )/m);
  return h('div', { class: 'col cheat' },
    h('header', { class: 'lesson-head' }, h('h1', null, 'Шпаргалка'), h('p', { class: 'sum' }, 'Синтаксис і найпотрібніші функції на одній сторінці.')),
    h('div', { class: 'grid' }, sections.map((s) => h('section', null, renderMd(s)))));
}

// ================================================================ бокова панель, маршрути, тема

const sideMoons = new Map();
const ICONS = {
  play: '<path d="M4 4l5 5-5 5M11 15h6"/>',
  cheat: '<path d="M5 3h8l3 3v11H5zM8 9h5M8 12h5"/>',
  theme: '<circle cx="10" cy="10" r="6.5"/><path d="M10 3.5v13" /><path d="M10 3.5a6.5 6.5 0 0 1 0 13" fill="currentColor"/>',
};
const icon = (n) => { const t = document.createElement('template'); t.innerHTML = `<svg class="ico" viewBox="0 0 20 20" aria-hidden="true">${ICONS[n]}</svg>`; return t.content.firstChild; };

function updateSideCount() {
  const n = solvedIn(allTasks);
  $('#side-count').textContent = `${n} з ${allTasks.length} ${plural(allTasks.length, 'завдання', 'завдань', 'завдань')} розв’язано`;
}
function buildSidebar() {
  sideMoons.clear();
  const link = (href, lead, text) => h('a', { class: 'side-link', href }, lead, h('span', null, text));
  $('#sidebar').replaceChildren(
    h('div', { class: 'side-head' }, h('a', { href: '#/' }, 'Lua-курс'), h('small', { id: 'side-count' })),
    h('nav', { class: 'side-nav', 'aria-label': 'Уроки' }, chapters.map((c) => [
      h('h2', null, c.title),
      h('ul', null, c.lessons.map((l) => {
        const m = moon(20, phaseOf(l.tasks));
        sideMoons.set(l.id, m);
        return h('li', null, link(`#/${l.id}`, m, l.title));
      }))])),
    h('div', { class: 'side-foot' },
      link('#/play', icon('play'), 'Пісочниця'),
      link('#/cheatsheet', icon('cheat'), 'Шпаргалка'),
      h('button', { class: 'side-link', type: 'button', onclick: toggleTheme }, icon('theme'), h('span', { id: 'theme-label' }))));
  updateSideCount();
  applyTheme();
}

const systemDark = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (store.theme ? store.theme === 'dark' : systemDark.matches);
function applyTheme() {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light';
  const label = $('#theme-label');
  if (label) label.textContent = isDark() ? 'Світла тема' : 'Темна тема';
}
function toggleTheme() { store.theme = isDark() ? 'light' : 'dark'; save(); applyTheme(); }
systemDark.addEventListener('change', applyTheme);

function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  $('#menu-btn').setAttribute('aria-expanded', open);
  if (open) $('#sidebar a').focus();
}
$('#menu-btn').addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
$('#scrim').addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); $('#menu-btn').focus(); }
});

let first = true;
function route() {
  const id = location.hash.replace(/^#\/?/, '');
  const lesson = lessons.find((l) => l.id === id);
  const page = lesson ? lessonPage(lesson) : id === 'play' ? playPage() : id === 'cheatsheet' ? cheatPage() : homePage();
  const title = lesson?.title || { play: 'Пісочниця', cheatsheet: 'Шпаргалка' }[id];
  document.title = title ? `${title} · Lua-курс` : 'Lua: інтерактивний курс';
  $('#main').replaceChildren(page);
  for (const a of document.querySelectorAll('#sidebar .side-link[href]')) {
    if (a.getAttribute('href') === `#/${id}` && id) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest' }); }
    else a.removeAttribute('aria-current');
  }
  setMenu(false);
  if (!first) { scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
  first = false;
}
// Посилання «До вмісту» веде на #main і не має міняти сторінку.
$('.skip').addEventListener('click', (e) => { e.preventDefault(); $('#main').focus(); });
addEventListener('hashchange', route);
addEventListener('pagehide', save);

// ================================================================ самоперевірка курсу

/** Для редагування уроків: у консолі браузера виконай  await luaCourse.selftest() */
window.luaCourse = {
  async selftest() {
    const problems = [], examples = [];
    for (const l of lessons) {
      for (const b of l.blocks) {
        const md = b.type === 'md' ? b.text : b.type === 'task' ? b.desc : '';
        for (const m of md.matchAll(/^```(lua.*)\n([\s\S]*?)^```$/gm)) {
          const r = await runner.run({ code: m[2] });
          if (!!r.error !== m[1].includes('err')) problems.push({ lesson: l.id, example: m[2].slice(0, 80), error: r.error });
          examples.push({ lesson: l.id, code: m[2], output: r.output, error: r.error?.message });
        }
        if (b.type === 'quiz' && (b.options.filter((o) => o.right).length !== 1 || !b.because)) problems.push({ lesson: l.id, quiz: b.question });
        if (b.type !== 'task') continue;
        const sol = await runner.run({ code: b.solution, tests: b.tests });
        const failed = sol.tests.filter((t) => !t.ok);
        if (sol.error || failed.length || !sol.tests.length) problems.push({ task: b.id, solutionFails: sol.error || failed });
        const st = await runner.run({ code: b.start, tests: b.tests });
        if (!st.error && st.tests.every((t) => t.ok)) problems.push({ task: b.id, starterPasses: true });
      }
    }
    return { lessons: lessons.length, tasks: allTasks.length, problems, examples };
  },
  run: runner.run,
  explain,
};

buildSidebar();
route();
runner.warm();
})();
