// The recording page (#239): one line on the screen, record, hear, next. The sounds stay in this browser (IndexedDB) until a press
// saves one zip file with the names that the game knows, for audio/vi/. No server, no library.
/* global RECORD_LINES */
(function (root) {
  // A zip file with no compression: a sound is small already. files: [{ name, data: Uint8Array }] → Uint8Array.
  const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (data) => { let c = 0xffffffff; for (const b of data) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const nums = (...list) => list.flatMap(([v, size]) => Array.from({ length: size }, (_, i) => (v / 256 ** i) & 255));
  function zip(files) {
    const parts = [];
    const index = [];
    let at = 0;
    const put = (...a) => { for (const x of a) { parts.push(x); at += x.length; } };
    for (const { name, data } of files) {
      const label = new TextEncoder().encode(name);
      const same = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc(data), 4], [data.length, 4], [data.length, 4], [label.length, 2], [0, 2]];
      index.push(nums([0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), [...label]);
      put(nums([0x04034b50, 4], ...same), label, data);
    }
    const from = at;
    put(...index);
    put(nums([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [at - from, 4], [from, 4], [0, 2]));
    const out = new Uint8Array(at);
    let k = 0;
    for (const p of parts) { out.set(p, k); k += p.length; }
    return out;
  }
  // The files of the zip: each sound under the key of its line, and index.json, which the game reads (src/ui/speak.js).
  const END = { mp4: 'm4a', webm: 'webm', ogg: 'ogg', wav: 'wav' };
  const ending = (type) => END[Object.keys(END).find((k) => String(type).includes(k))] ?? 'webm';
  function pack(sounds) {
    const files = {};
    const list = sounds.map(({ key, type, data }) => { files[key] = `${key}.${ending(type)}`; return { name: files[key], data }; });
    return [...list, { name: 'index.json', data: new TextEncoder().encode(`${JSON.stringify({ files }, null, 1)}\n`) }];
  }
  root.RecordZip = { zip, pack, crc, ending };
  if (typeof document === 'undefined') return;

  const lines = RECORD_LINES;
  const el = (id) => document.getElementById(id);
  const sounds = new Map(); // key → { key, type, blob }
  let at = 0;
  let taping = null;
  let player = null;
  const store = new Promise((resolve) => {
    try {
      const open = indexedDB.open('tre-record', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('sounds', { keyPath: 'key' });
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
  const line = () => lines[at];
  function draw() {
    const l = line();
    const own = sounds.get(l.key);
    el('who').textContent = l.who;
    el('moment').textContent = l.moment;
    el('text').textContent = l.text;
    el('count').textContent = `Câu ${at + 1} / ${lines.length} · đã ghi ${sounds.size}`;
    el('bar').style.width = `${(100 * sounds.size) / lines.length}%`;
    el('done').hidden = !own;
    el('record').textContent = taping ? 'Dừng' : own ? 'Ghi lại' : 'Ghi';
    el('record').classList.toggle('on', Boolean(taping));
    el('hear').disabled = Boolean(taping) || !own;
    for (const id of ['back', 'next', 'skip', 'save']) el(id).disabled = Boolean(taping);
    el('save').disabled = Boolean(taping) || !sounds.size;
    el('save').textContent = `Lưu ${sounds.size} câu thành một tệp`;
  }
  const tell = (text) => { el('note').textContent = text; };
  const go = (n) => { player?.pause(); at = (n + lines.length) % lines.length; try { localStorage.setItem('tre-record-at', at); } catch { /* no store */ } tell(''); draw(); };
  const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
  async function record() {
    if (taping) return taping.stop();
    player?.pause();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return tell('Trang chưa được dùng micro. Hãy cho phép micro, rồi bấm Ghi.');
    }
    const key = line().key;
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const tape = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 64000 } : {});
    const bits = [];
    tape.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
    tape.onstop = async () => {
      for (const t of stream.getTracks()) t.stop();
      taping = null;
      const sound = { key, type: tape.mimeType, blob: new Blob(bits, { type: tape.mimeType }) };
      if (sound.blob.size) {
        sounds.set(key, sound);
        (await store)?.transaction('sounds', 'readwrite').objectStore('sounds').put(sound);
      }
      draw();
    };
    taping = tape;
    tape.start();
    draw();
  }
  function hear() {
    player?.pause();
    player = new Audio(URL.createObjectURL(sounds.get(line().key).blob));
    player.play().catch(() => tell('Máy không phát được câu này. Hãy ghi lại.'));
  }
  async function save() {
    const list = [];
    for (const l of lines) {
      const s = sounds.get(l.key);
      if (s) list.push({ key: s.key, type: s.type, data: new Uint8Array(await s.blob.arrayBuffer()) });
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([zip(pack(list))], { type: 'application/zip' }));
    a.download = 'audio-vi.zip';
    a.click();
    tell(`Đã lưu audio-vi.zip. Mở tệp này, rồi chép tất cả vào thư mục audio/vi/.${list.some((s) => ending(s.type) !== 'm4a') ? ' Máy này ghi kiểu webm: iPad cũ có thể không phát được.' : ''}`);
  }
  el('record').onclick = record;
  el('hear').onclick = hear;
  el('next').onclick = () => go(at + 1);
  el('back').onclick = () => go(at - 1);
  el('skip').onclick = () => { for (let k = 1; k <= lines.length; k++) if (!sounds.has(lines[(at + k) % lines.length].key)) return go(at + k); return tell('Đã ghi đủ tất cả các câu!'); };
  el('save').onclick = save;
  (async () => {
    const db = await store;
    if (db) await new Promise((ok) => { const all = db.transaction('sounds').objectStore('sounds').getAll(); all.onsuccess = () => { for (const s of all.result) if (lines.some((l) => l.key === s.key)) sounds.set(s.key, s); ok(); }; all.onerror = ok; });
    try { at = Math.min(lines.length - 1, Number(localStorage.getItem('tre-record-at')) || 0); } catch { at = 0; }
    draw();
  })();
})(typeof window === 'undefined' ? globalThis : window);
