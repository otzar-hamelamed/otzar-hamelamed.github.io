// קובצי וורד (docx) לדף הקשר ולמבחנים, בלי ספריות ובלי אינטרנט.
// DKWord.make([['t' כותרת | 's' שורה באמצע | 'h' כותרת חלק | 'p' שורה, טקסט]]) → קובץ וורד חדש
// DKWord.fill(קובץ, { שם: טקסט }) → { blob, used, unknown, empty }   מחליף כל {שם} בטקסט, ושומר על כל העיצוב של הקובץ
// DKWord.keep({ name, buf }, מפתח) / DKWord.saved(מפתח)   התבנית של המורה, בדפדפן הזה (IndexedDB). בלי מפתח = דף הקשר; 'mivchan' = מבחנים
window.DKWord = (function () {
  'use strict';
  const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', enc = new TextEncoder(), dec = new TextDecoder();

  /* ---------- zip: קובץ שלא השתנה עובר כמו שהוא (דחוס), כולל תמונות ---------- */
  const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const text = (name, s) => { const raw = enc.encode(s); return { name: enc.encode(name), raw, method: 0, crc: crc(raw), size: raw.length }; };
  function zip(files) {
    const parts = [], dir = []; let at = 0;
    const rec = (sig, n, fill) => { const v = new DataView(new ArrayBuffer(n)); v.setUint32(0, sig, true); fill(v); return new Uint8Array(v.buffer); };
    files.forEach(f => {
      const off = at, meta = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, f.method, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, f.crc, true); v.setUint32(o + 14, f.raw.length, true); v.setUint32(o + 18, f.size, true); v.setUint16(o + 22, f.name.length, true); };
      const h = rec(0x04034b50, 30, v => meta(v, 4));
      parts.push(h, f.name, f.raw); at += h.length + f.name.length + f.raw.length;
      dir.push(rec(0x02014b50, 46, v => { v.setUint16(4, 20, true); meta(v, 6); v.setUint32(42, off, true); }), f.name);
    });
    const size = dir.reduce((s, x) => s + x.length, 0);
    return new Blob([...parts, ...dir, rec(0x06054b50, 22, v => { v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); })], { type: MIME });
  }
  function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('זה לא קובץ וורד מסוג docx. בוורד: "שמירה בשם", ובוחרים docx.');
    const n = v.getUint16(e + 10, true), out = []; let p = v.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) {
      const method = v.getUint16(p + 10, true), len = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), off = v.getUint32(p + 42, true);
      const at = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
      out.push({ name: u.slice(p + 46, p + 46 + nl), raw: u.slice(at, at + len), method, crc: v.getUint32(p + 16, true), size: v.getUint32(p + 24, true) });
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return out;
  }
  const read = async f => dec.decode(f.method ? await new Response(new Blob([f.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : f.raw);

  /* ---------- מילוי התבנית ---------- */
  // וורד מפצל לפעמים מילה אחת לכמה קטעים, ולכן מחפשים בטקסט של כל הפסקה יחד.
  // מי שמקליד סוגריים בעברית עלול להחליף ביניהם, ולכן גם }שם{ מתקבל
  const RE = /[{}]\s*([^{}\n]{1,40}?)\s*[{}]/g;
  const norm = s => s.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim();
  function fillXml(xml, M, R) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('הקובץ פגום');
    [...doc.getElementsByTagNameNS(W, 'p')].forEach(p => {
      const ts = [...p.getElementsByTagNameNS(W, 't')].filter(t => { let x = t.parentNode; while (x && !(x.localName === 'p' && x.namespaceURI === W)) x = x.parentNode; return x === p; });
      const all = ts.map(t => t.textContent).join(''), hits = [...all.matchAll(RE)].map(m => ({ at: m.index, end: m.index + m[0].length, k: norm(m[1]) }));
      hits.reverse().forEach(h => {
        if (!(h.k in M)) { R.unknown.add(h.k); return; }
        R.used.add(h.k); if (!M[h.k]) R.empty.add(h.k);
        let pos = 0, done = false;
        ts.forEach(t => {
          const s = t.textContent, a = Math.max(0, h.at - pos), b = Math.min(s.length, h.end - pos); pos += s.length;
          if (b <= 0 || a >= s.length) return;
          t.textContent = s.slice(0, a) + (done ? '' : M[h.k]) + s.slice(b); done = true;
        });
      });
      if (!hits.length) return;
      ts.forEach(t => {
        t.setAttribute('xml:space', 'preserve');
        const L = t.textContent.split('\n'); if (L.length < 2) return;
        let last = t; t.textContent = L[0];
        L.slice(1).forEach(l => { const br = doc.createElementNS(W, 'w:br'), n = t.cloneNode(false); n.textContent = l; last.after(br, n); last = n; });
      });
    });
    return HEAD + new XMLSerializer().serializeToString(doc.documentElement);
  }
  async function fill(buf, M) {
    const files = unzip(buf), R = { used: new Set(), unknown: new Set(), empty: new Set() };
    if (!files.some(f => dec.decode(f.name) === 'word/document.xml')) throw new Error('זה לא קובץ וורד מסוג docx. בוורד: "שמירה בשם", ובוחרים docx.');
    for (let i = 0; i < files.length; i++) {
      const n = dec.decode(files[i].name);
      if (/^word\/(document|header\d*|footer\d*)\.xml$/.test(n)) { const s = await read(files[i]); if (/[{}]/.test(s)) files[i] = text(n, fillXml(s, M, R)); }
    }
    return { blob: zip(files), used: [...R.used], unknown: [...R.unknown], empty: [...R.empty] };
  }

  /* ---------- קובץ חדש ---------- */
  function make(L) {
    const S = { t: [52, 'center', '5A3414', 1], s: [28, 'center', '8A6420', 1], h: [32, 'start', '5A3414', 1], p: [26, 'start', '', 0] };
    const para = ([k, s]) => {
      const [z, al, c, b] = S[k], bold = b ? '<w:b/><w:bCs/>' : '';
      return `<w:p><w:pPr>${k === 'h' ? '<w:keepNext/>' : ''}<w:bidi/><w:spacing w:before="${k === 'h' ? 240 : 0}" w:after="80"/><w:jc w:val="${al}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="David" w:hAnsi="David" w:cs="David"/>${bold}${c ? `<w:color w:val="${c}"/>` : ''}<w:sz w:val="${z}"/><w:szCs w:val="${z}"/><w:rtl/></w:rPr><w:t xml:space="preserve">${X(s)}</w:t></w:r></w:p>`;
    };
    const P = 'http://schemas.openxmlformats.org/package/2006/';
    return zip([
      text('[Content_Types].xml', HEAD + `<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${MIME}.main+xml"/></Types>`),
      text('_rels/.rels', HEAD + `<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`),
      text('word/document.xml', HEAD + `<w:document xmlns:w="${W}"><w:body>${L.filter(x => x[1]).map(para).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1100" w:bottom="1000" w:left="1100" w:header="600" w:footer="600" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`)
    ]);
  }

  /* ---------- שמירת התבנית בדפדפן ---------- */
  function db(fn) {
    return new Promise((ok, bad) => {
      const r = indexedDB.open('otzar_daf_kesher', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onerror = () => bad(r.error);
      r.onsuccess = () => { const D = r.result, tx = D.transaction('t', 'readwrite'), q = fn(tx.objectStore('t')); tx.oncomplete = () => { D.close(); ok(q.result); }; tx.onerror = () => { D.close(); bad(tx.error); }; };
    });
  }
  return { make, fill, keep: (t, k) => db(s => s.put(t, k || 'tavnit')), saved: k => db(s => s.get(k || 'tavnit')) };
})();
