/* Web Worker: тримає рушій Lua 5.4 (wasmoon) і виконує код учня.
   Окремий потік потрібен, щоб нескінченний цикл не підвісив сторінку. */
(() => {
  const MAX_OUT = 120000;
  let factory;
  let prelude = '';

  async function init({ wasm, preludeSrc }) {
    prelude = preludeSrc;
    const raw = atob(wasm.replace(/\s+/g, ''));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    // Рушій просить свій .wasm через fetch. Віддаємо вбудовані байти, мережа не потрібна.
    self.fetch = async () =>
      new Response(bytes, { status: 200, headers: { 'Content-Type': 'application/wasm' } });
    factory = new self.wasmoon.LuaFactory('https://embedded.invalid/glue.wasm');
    const lua = await factory.createEngine();
    lua.global.close();
  }

  async function run({ id, code, tests }) {
    const lua = await factory.createEngine({ enableProxy: false });
    let buf = '';
    let writes = 0;
    let total = 0;
    let last = performance.now();
    let error = null;

    const flush = () => {
      if (buf) self.postMessage({ type: 'out', id, text: buf });
      buf = '';
      last = performance.now();
    };

    lua.global.set('__host', (kind, a, b, c) => {
      if (kind === 'out') {
        if (total > MAX_OUT) return;
        total += a.length;
        buf += a;
        if (total > MAX_OUT) buf += '\n… вивід обрізано, його забагато\n';
        // Перші рядки віддаємо одразу, щоб їх було видно, навіть якщо далі програма зависне.
        if (++writes < 100 || performance.now() - last > 40) flush();
      } else if (kind === 'test' || kind === 'testerr') {
        self.postMessage({ type: 'test', id, name: a, ok: b, msg: c, crashed: kind === 'testerr' });
      } else if (kind === 'error') {
        error = { kind: a, message: b };
      }
    });
    lua.global.set('__code', code);
    lua.global.set('__seed', crypto.getRandomValues(new Int32Array(1))[0]);
    if (tests) lua.global.set('__tests', tests);

    self.postMessage({ type: 'start', id });
    const t0 = performance.now();
    try {
      lua.doStringSync(prelude);
    } catch (e) {
      if (!error) error = { kind: 'internal', message: String((e && e.message) || e) };
    }
    const ms = performance.now() - t0;
    flush();
    try { lua.global.close(); } catch (e) { /* стан уже закрито */ }
    self.postMessage({ type: 'done', id, error, ms });
  }

  let chain = Promise.resolve();
  self.onmessage = ({ data }) => {
    chain = chain
      .then(() => (data.type === 'init' ? init(data) : run(data)))
      .then(() => { if (data.type === 'init') self.postMessage({ type: 'ready' }); })
      .catch((e) => self.postMessage({ type: 'fatal', id: data.id, message: String((e && e.message) || e) }));
  };
})();
