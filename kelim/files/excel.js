// קובץ אקסל אמיתי (xlsx) בלי ספריות ובלי אינטרנט, מימין לשמאל.
// Excel.download('שם הקובץ', [{ name: 'שם הגיליון', rows: [['שם', 'נקודות'], ['...', 3]], widths: [24, 10], head: 1 }])
// תא = טקסט, מספר, Date, או ריק. head = כמה שורות ראשונות הן כותרת (מודגשות ונשארות למעלה בגלילה). ברירת המחדל 1.
// לא חובה: side = כמה עמודות ראשונות נשארות במקום בגלילה, merges = תאים מאוחדים (['A1:C1']),
// ותא עם עיצוב { v: ערך, s: עיצוב }: title כותרת גדולה, note הערה, mid ממורכז, red אדום, orange כתום, gray אפור, green ירוק.
window.Excel = (function () {
  'use strict';
  const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  // העיצובים לפי הסדר שלהם ב-styles.xml: 0 = בלי, 1 = כותרת עמודה, 2 = תא רגיל
  const STY = ['', 'head', 'cell', 'title', 'note', 'mid', 'red', 'orange', 'gray', 'green', 'date'];
  const isObj = v => v && typeof v === 'object' && !(v instanceof Date);
  const val = v => isObj(v) ? v.v : v;
  const len = v => { v = val(v); return v == null ? 0 : v instanceof Date ? 10 : String(v).length; };

  function sheetXml(sh) {
    const rows = sh.rows || [], head = sh.head == null ? 1 : sh.head, side = sh.side || 0, n = Math.max(1, ...rows.map(r => r.length));
    // רוחב עמודה: מה שביקשו, או לפי הטקסט הארוך ביותר
    const w = i => (sh.widths && sh.widths[i]) || Math.min(60, Math.max(8, ...rows.map(r => len(r[i]) + 3)));
    const cell = (v, r, c) => {
      const ref = col(c) + (r + 1), own = isObj(v) ? STY.indexOf(v.s) : -1; v = val(v);
      const st = ` s="${own > 0 ? own : r < head ? 1 : v instanceof Date ? 10 : 2}"`;
      if (v instanceof Date) v = Math.round(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()) / 864e5) + 25569;
      if (v == null || v === '') return `<c r="${ref}"${st}/>`;
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
      return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`;
    };
    return HEAD + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0">' +
      (head || side ? `<pane${side ? ` xSplit="${side}"` : ''}${head ? ` ySplit="${head}"` : ''} topLeftCell="${col(side)}${head + 1}" activePane="${head && side ? 'bottomRight' : head ? 'bottomLeft' : 'topRight'}" state="frozen"/>` : '') + '</sheetView></sheetViews>' +
      `<cols>${Array.from({ length: n }, (_, i) => `<col min="${i + 1}" max="${i + 1}" width="${w(i)}" customWidth="1"/>`).join('')}</cols>` +
      `<sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i, c)).join('')}</row>`).join('')}</sheetData>` +
      (sh.merges && sh.merges.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '') + '</worksheet>';
  }

  /* ---------- zip בלי דחיסה ---------- */
  const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
    const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5, date = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    const rec = (sig, len, fill) => { const v = new DataView(new ArrayBuffer(len)); v.setUint32(0, sig, true); fill(v); return new Uint8Array(v.buffer); };
    files.forEach(([name, text]) => {
      const nm = enc.encode(name), b = enc.encode(text), c = crc(b), off = at;
      const meta = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, nm.length, true); };
      const h = rec(0x04034b50, 30, v => meta(v, 4));
      parts.push(h, nm, b); at += h.length + nm.length + b.length;
      dir.push(rec(0x02014b50, 46, v => { v.setUint16(4, 20, true); meta(v, 6); v.setUint32(42, off, true); }), nm);
    });
    const size = dir.reduce((s, x) => s + x.length, 0);
    const end = rec(0x06054b50, 22, v => { v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); });
    return new Blob([...parts, ...dir, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function blob(sheets) {
    const used = {};
    // שם גיליון באקסל: עד 31 תווים, בלי : \ / ? * [ ] ובלי כפילויות
    const names = sheets.map((s, i) => { const b = String(s.name || 'גיליון ' + (i + 1)).replace(/[:\\/?*[\]]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 28) || 'גיליון'; let k = b, j = 2; while (used[k]) k = b + ' ' + j++; used[k] = 1; return k; });
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/relationships', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const side = ['left', 'right', 'top', 'bottom'].map(x => `<${x} style="thin"><color rgb="FFD9C9A3"/></${x}>`).join('');
    // גופן: [גודל, צבע, תגים]. עיצוב תא: [תבנית מספר, גופן, רקע, מסגרת, יישור]
    const FONTS = [[12, '', ''], [12, '341C08', '<b/>'], [16, '341C08', '<b/>'], [11, '6B5641', '<i/>'], [12, 'A12A1A', '<b/>'], [12, '9A5B00', '<b/>'], [12, '5B6470', ''], [12, '1F7A4D', '']]
      .map(([z, c, t]) => `<font>${t}<sz val="${z}"/>${c ? `<color rgb="FF${c}"/>` : ''}<name val="Arial"/></font>`).join('');
    const XFS = [[0, 0, 0, 0, ''], [0, 1, 2, 1, 'right'], [0, 0, 0, 1, 'right'], [0, 2, 0, 0, 'right'], [0, 3, 0, 0, 'right'], [0, 0, 0, 1, 'center'], [0, 4, 3, 1, 'center'], [0, 5, 4, 1, 'center'], [0, 6, 5, 1, 'center'], [0, 7, 0, 1, 'center'], [164, 0, 0, 1, 'center']];
    return zip([
      ['[Content_Types].xml', HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'],
      ['_rels/.rels', HEAD + `<Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', HEAD + `<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${X(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', HEAD + `<Relationships xmlns="${P}">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', HEAD + `<styleSheet xmlns="${M}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="8">${FONTS}</fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${['F5E8C4', 'FBE3DF', 'FDEFD5', 'ECEEF0'].map(c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${side}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${XFS.length}">${XFS.map(([n, f, l, b, a]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${l}" borderId="${b}" xfId="0"${n ? ' applyNumberFormat="1"' : ''} applyFont="1" applyFill="1" applyBorder="1"${a ? ` applyAlignment="1"><alignment horizontal="${a}" vertical="center"${f === 1 ? ' wrapText="1"' : ''} readingOrder="2"/></xf>` : '/>'}`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)])
    ]);
  }
  function download(name, sheets) {
    const a = document.createElement('a'), url = URL.createObjectURL(blob(sheets));
    a.href = url; a.download = String(name).replace(/[\\/:*?"<>|]/g, '').replace(/\.xlsx$/, '') + '.xlsx';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return { blob, download, col };
})();
