// המבוך בתלת־ממד (three.js, מהאתר עצמו): הולכים בפנים ("w"), או מבט מלמעלה באלכסון ("t").
// אותו מבוך, אותן אותיות ואותם חפצים של הדו־ממד. כל המשחק עצמו (מה נאסף, האם הגיעו) נמצא ב-mavoch.js.
// הציור מתעדכן רק כשמשהו זז, כדי לא להכביד על מחשבים חלשים.
window.MV3D = (function () {
  'use strict';
  const LIB = '/assets/vendor/three-r128.min.js';
  const CELL = 2, WH = 1.75, EYE = 1.02;
  let T = null, loading = null;
  function supported() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }
  function load() {
    if (window.THREE) return Promise.resolve();
    return loading || (loading = new Promise((ok, no) => {
      const s = document.createElement('script');
      // בקובץ שירד לדיסק הספרייה נמצאת בתוך הקובץ עצמו
      const off = window.OTZAR_OFF && OTZAR_OFF.A && OTZAR_OFF.A[LIB];
      if (off) { s.textContent = off; document.head.appendChild(s); window.THREE ? ok() : no(new Error('three')); return; }
      s.src = LIB; s.onload = () => window.THREE ? ok() : no(new Error('three')); s.onerror = () => { loading = null; no(new Error('three')); };
      document.head.appendChild(s);
    }));
  }

  /* ---------- מרקמים מצוירים ---------- */
  function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
  function tex(c, rx, ry) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rx) t.repeat.set(rx, ry); t.anisotropy = 4; return t; }
  function wallTex(id, t, r) {
    return canvas(256, 256, (g, w, h) => {
      const J = v => v * (r() - .5), shade = a => { g.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${-a})`; };
      g.fillStyle = t.wall; g.fillRect(0, 0, w, h);
      if (id === 'gan' || id === 'yaar') {
        for (let i = 0; i < 620; i++) { const x = r() * w, y = r() * h, s = 7 + r() * 11; g.fillStyle = [t.wall, t.top, t.edge, t.top][Math.floor(r() * 4)]; g.globalAlpha = .75; g.beginPath(); g.ellipse(x, y, s, s * .55, r() * 3, 0, 7); g.fill(); }
        g.globalAlpha = 1;
        if (id === 'gan') for (let i = 0; i < 16; i++) { const x = 14 + r() * (w - 28), y = 14 + r() * (h - 28), c = ['#fff', '#ffd84d', '#f48fb1', '#e57373'][i % 4]; for (let k = 0; k < 5; k++) { g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 4.6, 0, 7); g.fill(); } g.fillStyle = '#c98a00'; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); }
      } else if (id === 'yam') {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, t.top); gr.addColorStop(1, t.edge); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let y = 12; y < h; y += 22) { g.strokeStyle = `rgba(255,255,255,${.16 + r() * .3})`; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, y + Math.sin(x / w * Math.PI * 6 + y) * 5); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,.75)'; for (let x = 0; x < w; x += 8) { g.beginPath(); g.arc(x, 4 + r() * 5, 7, 0, 7); g.fill(); }
      } else if (id === 'kodesh') {
        for (let x = 0; x < w; x += 64) { const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, t.edge); gr.addColorStop(.12, t.wall); gr.addColorStop(.5, t.top); gr.addColorStop(.88, t.wall); gr.addColorStop(1, t.edge); g.fillStyle = gr; g.fillRect(x, 0, 64, h); }
        g.fillStyle = '#7d5a14'; [70, 178].forEach(y => { g.fillRect(0, y, w, 9); }); g.fillStyle = '#f7de93'; [71, 179].forEach(y => { g.fillRect(0, y, w, 3); });
      } else {
        const bh = id === 'ir' ? 32 : 64, bw = id === 'ir' ? 64 : 128;
        g.fillStyle = t.edge; g.fillRect(0, 0, w, h);
        for (let y = 0, k = 0; y < h; y += bh, k++) for (let x = -(k % 2) * bw / 2; x < w; x += bw) {
          g.fillStyle = t.wall; g.fillRect(x + 2, y + 2, bw - 4, bh - 4); shade(J(.34)); g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
          shade(.18); g.fillRect(x + 2, y + 2, bw - 4, 4); shade(-.16); g.fillRect(x + 2, y + bh - 7, bw - 4, 5);
          if (id !== 'ir') for (let q = 0; q < 6; q++) { shade(J(.3)); g.fillRect(x + 8 + r() * (bw - 26), y + 8 + r() * (bh - 22), 4 + r() * 12, 3 + r() * 4); }
        }
      }
    });
  }
  function floorTex(t, r) {
    return canvas(128, 128, (g, w, h) => {
      g.fillStyle = t.floor; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? t.dot : 'rgba(0,0,0,.05)'; g.globalAlpha = .6; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5 + r() * 4, 1 + r() * 2.4, r() * 3, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    });
  }
  const imgs = {};
  function symCanvas(k) {   // ציור SVG → קנבס (כך הוא נראה נכון גם על כרטיסי מסך ישנים)
    return imgs[k] || (imgs[k] = new Promise(ok => {
      const im = new Image(); im.onload = () => ok(canvas(256, 256, g => g.drawImage(im, 0, 0, 256, 256))); im.onerror = () => ok(canvas(8, 8, () => {})); im.src = MV.symUrl(k);
    }));
  }
  const letterCanvas = ch => canvas(256, 256, g => {
    g.fillStyle = '#8f6410'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
    const gr = g.createRadialGradient(96, 84, 10, 128, 128, 116); gr.addColorStop(0, '#fff6d2'); gr.addColorStop(1, '#f2c14e'); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 106, 0, 7); g.fill();
    g.fillStyle = '#4a2c08'; g.font = '900 168px "Frank Ruhl Libre",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 128, 138);
  });
  const labelCanvas = txt => canvas(512, 112, g => {
    g.font = '800 58px Assistant,Arial,sans-serif'; const w = Math.min(500, g.measureText(txt).width + 54), x = 256 - w / 2;
    g.fillStyle = 'rgba(52,28,8,.9)'; g.beginPath(); const q = 30; g.moveTo(x + q, 8); g.arcTo(x + w, 8, x + w, 104, q); g.arcTo(x + w, 104, x, 104, q); g.arcTo(x, 104, x, 8, q); g.arcTo(x, 8, x + w, 8, q); g.fill();
    g.fillStyle = '#ffe9a6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(txt, 256, 60, 470);
  });

  /* ---------- הקמה ----------
     o: { m, th, s, sl, e, el, view: 'w'|'t', st: המצב של המשחק (pos, got, trail), move(d) } */
  async function mount(el, o) {
    await load(); T = window.THREE;
    try { if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('900 40px "Frank Ruhl Libre"'), new Promise(r => setTimeout(r, 900))]); } catch (e) { /* גופן רגיל */ }
    const m = o.m, t = MV.THEMES[o.th] || MV.THEMES.midbar, r = MV.rng(m.seed + 9), walk = o.view === 'w';
    const need = [...new Set([o.s, o.e].concat(m.items.filter(i => i.s).map(i => i.s)))], sc = {};
    await Promise.all(need.map(async k => { sc[k] = await symCanvas(k); }));
    const rend = new T.WebGLRenderer({ antialias: true, alpha: !walk, powerPreference: 'low-power' });
    rend.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    rend.domElement.className = 'mv-gl'; el.appendChild(rend.domElement);
    const scene = new T.Scene(), sky = new T.Color(t.sky); 
    if (walk) { scene.background = sky; scene.fog = new T.Fog(sky, 7, 27); }   // מלמעלה: הרקע של הדף נראה מסביב
    const cam = new T.PerspectiveCamera(walk ? 68 : 42, 1, .05, 400);
    scene.add(new T.HemisphereLight(0xffffff, t.dark ? 0x3a4a80 : 0xb8a88a, t.dark ? .78 : .66));
    const sun = new T.DirectionalLight(t.dark ? 0xbfcaff : 0xfff2d6, t.dark ? .5 : .4); sun.position.set(6, 14, 9); scene.add(sun);
    const W = m.W * CELL, H = m.H * CELL, trash = [];
    const keep = x => { trash.push(x); return x; };
    const cx = c => (m.X(c) + .5) * CELL - W / 2, cz = c => (m.Y(c) + .5) * CELL - H / 2;

    // רצפה
    const ox = walk ? 60 : 0, oz = walk ? 60 : 0, fl = new T.Mesh(keep(new T.PlaneGeometry(W + ox, H + oz)), keep(new T.MeshLambertMaterial({ map: keep(tex(floorTex(t, r), (W + ox) / 2.6, (H + oz) / 2.6)) })));
    fl.rotation.x = -Math.PI / 2; scene.add(fl);

    // קירות: כל הקטעים באותו כיוון בגוש אחד (InstancedMesh)
    const segs = [], fence = [];
    const add = (x, z, v, big) => (big ? fence : segs).push([x, z, v]);
    for (let y = 0; y <= m.H; y++) for (let x = 0; x < m.W; x++) {
      const edge = y === 0 || y === m.H; if (!edge && m.open[m.id(x, y)] & 8) continue;
      add((x + .5) * CELL - W / 2, y * CELL - H / 2, 0, !edge && m.side(m.id(x, y - 1)) !== m.side(m.id(x, y)));
    }
    for (let x = 0; x <= m.W; x++) for (let y = 0; y < m.H; y++) {
      const edge = x === 0 || x === m.W; if (!edge && m.open[m.id(x, y)] & 4) continue;
      add(x * CELL - W / 2, (y + .5) * CELL - H / 2, 1, !edge && m.side(m.id(x - 1, y)) !== m.side(m.id(x, y)));
    }
    const wh = walk ? WH : 1.05, thick = t === MV.THEMES.gan || t === MV.THEMES.yaar ? .42 : .3;
    const wt = keep(tex(wallTex(o.th, t, r))), topM = keep(new T.MeshLambertMaterial({ color: t.top })), sideM = keep(new T.MeshLambertMaterial({ map: wt }));
    const build = (list, th, h, side, top) => {
      if (!list.length) return;
      const g = keep(new T.BoxGeometry(CELL - th, h, th)), im = new T.InstancedMesh(g, [side, side, top, top, side, side], list.length), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), at = {};
      list.forEach(([x, z, v], i) => {
        q.setFromAxisAngle(up, v ? Math.PI / 2 : 0); M.compose(new T.Vector3(x, h / 2, z), q, one); im.setMatrixAt(i, M);
        [-1, 1].forEach(k => { const a = v ? x : x + k * CELL / 2, b = v ? z + k * CELL / 2 : z; at[a.toFixed(2) + ',' + b.toFixed(2)] = [a, b]; });
      });
      im.frustumCulled = false; scene.add(im);
      // עמוד בכל פינה, מעט עבה וגבוה מהקיר: כך אין שני קירות באותו מקום
      const ps = Object.values(at), pg = keep(new T.BoxGeometry(th + .05, h + .05, th + .05)), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * th / CELL);
      const pm = new T.InstancedMesh(pg, [side, side, top, top, side, side], ps.length);
      ps.forEach(([x, z], i) => { M.makeTranslation(x, h / 2 + .025, z); pm.setMatrixAt(i, M); }); pm.frustumCulled = false; scene.add(pm);
    };
    build(segs, thick, wh, sideM, topM);
    if (fence.length) {
      const S = { wall: '#8b7a63', top: '#b9a88c', edge: '#4c4032' };
      build(fence, thick + .16, wh + .3, keep(new T.MeshLambertMaterial({ map: keep(tex(wallTex('har', S, r))) })), keep(new T.MeshLambertMaterial({ color: S.top })));
    }

    // הסולם: שני סולמות שנשענים על החומה, אחד מכל צד
    if (m.ladder) {
      const wood = keep(new T.MeshLambertMaterial({ color: '#b5742c' })), dark = keep(new T.MeshLambertMaterial({ color: '#7a4718' }));
      const len = wh + .85, lean = .34;
      [1, -1].forEach(sd => {
        const g = new T.Group();
        [-.3, .3].forEach(z => { const b = new T.Mesh(keep(new T.BoxGeometry(.09, len, .09)), dark); b.position.set(0, len / 2, z); g.add(b); });
        for (let k = 0; k < 6; k++) { const b = new T.Mesh(keep(new T.BoxGeometry(.07, .07, .62)), wood); b.position.set(0, .22 + k * (len - .35) / 5, 0); g.add(b); }
        g.position.set(cx(m.ladder.a) - CELL / 2 + sd * (thick / 2 + .12 + Math.sin(lean) * len * .72), 0, cz(m.ladder.a)); g.rotation.z = sd * lean; scene.add(g);
      });
    }

    // סמלים, אותיות ותוויות: תמיד פונים אל מי שמסתכל
    const spr = (c, w, h) => { const mt = keep(new T.SpriteMaterial({ map: keep(tex(c)), transparent: true, alphaTest: .05, fog: false })), s = new T.Sprite(mt); s.scale.set(w, h || w, 1); scene.add(s); return s; };
    const big = Math.max(1, m.W / 13), k = walk ? 1 : Math.min(2, 1.35 * big);   // במבוך גדול גם הציורים גדולים יותר
    const items = m.items.map(it => { const s = spr(it.ch ? letterCanvas(it.ch) : sc[it.s], (it.ch ? .62 : .8) * k); s.position.set(cx(it.c), walk ? .82 : 1.15, cz(it.c)); s.userData.y = s.position.y; return s; });
    const ds = walk ? 1.25 : 3.4 * big, off = CELL / 2 + ds * .56, end = spr(sc[o.e], ds), start = walk ? null : spr(sc[o.s], ds);
    end.position.set(cx(m.end) - (walk ? .35 : off), walk ? .84 : ds * .55, cz(m.end));
    if (start) { start.position.set(cx(m.start) + off, ds * .55, cz(m.start)); start.material.opacity = .95; }
    if (o.el) { const s = spr(labelCanvas(o.el), walk ? 1.15 : 4.4 * big, walk ? .25 : .96 * big); s.position.set(end.position.x, walk ? 1.62 : .2, end.position.z + (walk ? 0 : 2.2 * big)); s.renderOrder = 6; if (!walk) s.material.depthTest = false; }
    if (o.sl && !walk) { const s = spr(labelCanvas(o.sl), 4.4 * big, .96 * big); s.position.set(start.position.x, .2, start.position.z + 2.2 * big); s.renderOrder = 6; s.material.depthTest = false; }
    const glow = (c, col) => { const d = new T.Mesh(keep(new T.CircleGeometry(.72, 28)), keep(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .55 }))); d.rotation.x = -Math.PI / 2; d.position.set(cx(c), .02, cz(c)); scene.add(d); };
    glow(m.end, 0xffd84d); glow(m.start, 0x7ad3a8);
    const tok = walk ? null : spr(sc[o.s], Math.min(2.3, 1.75 * big));
    if (tok) tok.renderOrder = 5;

    // סימני הדרך: נקודות על הרצפה במקומות שכבר עברו בהם
    const dotG = keep(new T.CircleGeometry(.13, 14)), dotM = keep(new T.MeshBasicMaterial({ color: t.trail })), dots = new T.InstancedMesh(dotG, dotM, m.N); dots.count = 0; dots.frustumCulled = false; scene.add(dots);
    const solM = keep(new T.MeshBasicMaterial({ color: 0x2f9e6e })), sol = new T.InstancedMesh(keep(new T.CircleGeometry(.24, 16)), solM, m.path.length); sol.count = 0; sol.frustumCulled = false; scene.add(sol);
    const flat = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), one = new T.Vector3(1, 1, 1), Mx = new T.Matrix4();
    const put = (im, cells, y) => { cells.forEach((c, i) => { Mx.compose(new T.Vector3(cx(c), y, cz(c)), flat, one); im.setMatrixAt(i, Mx); }); im.count = cells.length; im.instanceMatrix.needsUpdate = true; };

    /* ---------- תנועה ---------- */
    let dead = false, raf = 0, dir = 2, yaw = 0, tYaw = 0, anim = null, w = 0, h = 0, portrait = false, bob = 0, queue = null, last = 0;
    const YAW = [-Math.PI / 2, Math.PI, Math.PI / 2, 0];   // כיוון במבוך → סיבוב המצלמה
    const P = { x: cx(o.st.pos), y: 0, z: cz(o.st.pos) };
    // בהתחלה מסתכלים אל הדרך הפתוחה
    dir = m.next(m.start, 2) >= 0 ? 2 : [1, 3, 0].find(d => m.next(o.st.pos, d) >= 0); yaw = tYaw = YAW[dir];
    function place() {
      if (walk) {
        cam.position.set(P.x + Math.sin(yaw) * .55, EYE + P.y + Math.sin(bob) * .025, P.z + Math.cos(yaw) * .55); cam.rotation.set(-.07, yaw, 0, 'YXZ');
      } else if (tok) tok.position.set(P.x, .95 + P.y, P.z);
    }
    // המבט מלמעלה: מצלמה קרובה ככל האפשר, כך שכל המבוך והציורים שבצדדים נכנסים. בטלפון המבוך מסתובב לאורך, אם כך הוא גדול יותר
    const corners = []; [-1, 1].forEach(a => [-1, 1].forEach(b => [0, wh].forEach(y => corners.push([a * W / 2, y, b * H / 2]))));
    [start, end].forEach(q => { if (q) [-1, 1].forEach(a => [[ds * .55, 0], [-ds * .5, 0], [-ds * .3, 2.6 * big]].forEach(([y, z]) => corners.push([q.position.x + a * ds * .55, Math.max(0, q.position.y + y), q.position.z + z]))); });
    function look(port, d) {
      const tl = port ? .3 : .5, v = new T.Vector3();
      cam.up.set(port ? 1 : 0, 0, port ? 0 : -1); cam.position.set(port ? -Math.sin(tl) * d : 0, Math.cos(tl) * d, port ? 0 : Math.sin(tl) * d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9, ok = true;
      corners.forEach(c => { v.set(c[0], c[1], c[2]).applyMatrix4(cam.matrixWorldInverse); if (v.z > -1) ok = false; v.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
      return { ok: ok && x1 - x0 < 1.95 && y1 - y0 < 1.93, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    }
    function frameTop() {
      if (walk) return;
      const near = port => { let lo = 5, hi = 260; for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; if (look(port, d).ok) hi = d; else lo = d; } return hi; };
      const a = near(false), b = near(true); portrait = b < a * .95;
      const c = look(portrait, portrait ? b : a), e = cam.projectionMatrix.elements; e[8] += c.x; e[9] += c.y;   // ממרכזים
    }
    function size() { w = el.clientWidth; h = el.clientHeight; if (!w || !h) return; rend.setSize(w, h, false); cam.aspect = w / h; if (walk) cam.fov = w < h ? 82 : 66; cam.updateProjectionMatrix(); frameTop(); place(); kick(); }
    const idle = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick(now) {
      raf = 0; if (dead) return;
      const dt = Math.min(60, now - (last || now)); last = now; let more = false;
      if (anim) {
        anim.t += dt / anim.d; const q = Math.min(1, anim.t), e = q < .5 ? 2 * q * q : 1 - Math.pow(2 - 2 * q, 2) / 2;
        P.x = anim.a.x + (anim.b.x - anim.a.x) * e; P.z = anim.a.z + (anim.b.z - anim.a.z) * e; P.y = anim.climb ? Math.sin(Math.PI * q) * (wh + .55) : 0; bob += dt / 60;
        if (q >= 1) { const f = anim.then; anim = null; P.y = 0; if (f) f(); if (queue) { const n = queue; queue = null; n(); } }
        more = true;
      }
      const dy = Math.atan2(Math.sin(tYaw - yaw), Math.cos(tYaw - yaw));
      if (Math.abs(dy) > .002) { yaw += dy * Math.min(1, dt / 75); more = true; } else yaw = tYaw;
      if (idle) items.forEach((s, i) => { if (s.visible) s.position.y = s.userData.y + Math.sin(now / 520 + i) * .05; });
      place(); rend.render(scene, cam);
      if (more) kick(); else { last = 0; if (idle && items.some(s => s.visible)) setTimeout(kick, 70); }   // תנודה קלה של החפצים, בקצב נמוך
    }
    function kick() { if (!raf && !dead) raf = requestAnimationFrame(tick); }
    function sync() {
      m.items.forEach((it, i) => { items[i].visible = !o.st.got[i]; });
      put(dots, o.st.trail, .03); kick();
    }
    const busy = () => !!anim && anim.t < .72;
    // המשחק הזיז את השחקן: מנפישים
    function moved(from, to, then) {
      const climb = m.ladder && (from === m.ladder.a && to === m.ladder.b || from === m.ladder.b && to === m.ladder.a);
      anim = { a: { x: P.x, z: P.z }, b: { x: cx(to), z: cz(to) }, t: 0, d: climb ? 1150 : walk ? 270 : 130, climb, then };
      kick();
    }
    function go(sgn) { if (busy()) { queue = () => go(sgn); return; } o.move(sgn > 0 ? dir : (dir + 2) % 4); }
    function turn(k) { dir = (dir + k + 4) % 4; tYaw = YAW[dir]; o.turned && o.turned(); kick(); }
    // key: 0 ימינה, 1 למטה, 2 שמאלה, 3 למעלה
    function key(d) {
      if (walk) { if (d === 3) go(1); else if (d === 1) go(-1); else turn(d === 0 ? 1 : -1); }
      else if (!busy()) o.move(MV.dirOf(d, portrait));
    }
    // גרירה: מסתובבים. נגיעה: קדימה, או סיבוב כשנוגעים בצד
    let dn = null;
    const cv = rend.domElement;
    cv.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', e => {
      if (!dn) return; const dx = e.clientX - dn[0], dy = e.clientY - dn[1]; dn = null;
      if (walk) { if (Math.abs(dx) > 40) return turn(dx > 0 ? -1 : 1); const x = (e.clientX - cv.getBoundingClientRect().left) / cv.clientWidth; key(x < .27 ? 2 : x > .73 ? 0 : 3); }
      else if (Math.abs(dx) > 22 || Math.abs(dy) > 22) key(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3));
    });
    const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(el); else addEventListener('resize', size);
    size(); sync();
    return {
      key, moved, sync, get dir() { return dir; }, solution(on) { put(sol, on ? m.path : [], .025); kick(); },
      hint(cells) { put(sol, cells, .025); if (walk && cells[1] != null) { const d = [0, 1, 2, 3].find(q => m.next(cells[0], q) === cells[1]); if (d != null) { dir = d; tYaw = YAW[d]; } } kick(); },
      jump() { anim = null; P.x = cx(o.st.pos); P.z = cz(o.st.pos); P.y = 0; sync(); },
      stop() { dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); else removeEventListener('resize', size); trash.forEach(x => x.dispose && x.dispose()); rend.dispose(); try { rend.forceContextLoss(); } catch (e) { /* */ } cv.remove(); }
    };
  }
  return { supported, load, mount };
})();
