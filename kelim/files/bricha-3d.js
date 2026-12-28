// חדרי בריחה בתלת־מימד: אותו חדר ואותן חידות של bricha.html, מצוירים עם three.js.
// מסתובבים בגרירה (עכבר או אצבע), מתקרבים בגלגלת או בצביטה, לוחצים על חפץ או על הדלת.
// הולכים בחדר: לוחצים על הרצפה, או בחצים (במקלדת ובכפתורים על המסך), כדי לראות גם חפץ שמסתתר מאחורי חפץ אחר.
// הכל מצויר בקוד, בלי תמונות ובלי דמויות של אנשים.
window.Bricha3D = (function () {
  'use strict';
  // קודם מהאתר עצמו. בקובץ שהורד מהיוצר ונפתח מהמחשב (או מאתר אחר): מהרשת
  const SRC = ['/assets/vendor/three-r128.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
  const R = 6;                       // רדיוס החדר במטרים
  let T = null, renderer = null, scene = null, camera = null, canvas = null, H = {};
  let room = null, on = false, raf = 0, last = 0, clock = 0;
  let yaw = 0, pitch = -.1, fov = 70, tYaw = 0, tPitch = -.1, tFov = 70, BASE = 70;
  let items = [], door = null, flames = [], anims = [], arrowEl = null, st = {}, hs = { arrow: false, glow: -1, hunt: false }, nP = 0;
  // הליכה בחדר: איפה עומדים (px, pz), לאן הולכים בלחיצה על הרצפה (goal), ואילו חצים לחוצים (keys)
  const EYE = 1.55, WALL = R - 1.2, BODY = .85, SPEED = 1.8, TURN = 1.8;
  let px = 0, pz = 0, goal = null, keys = { f: 0, b: 0, l: 0, r: 0 }, padEl = null, floorM = null;

  /* ---------- טעינה ---------- */
  function supported() {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; }
  }
  let loading = null;
  function load() {
    if (window.THREE) return Promise.resolve();
    return loading || (loading = new Promise((ok, no) => {
      const next = i => {
        if (i >= SRC.length) { loading = null; no(new Error('three')); return; }
        const s = document.createElement('script');
        s.src = SRC[i]; s.onload = () => (window.THREE ? ok() : next(i + 1)); s.onerror = () => next(i + 1);
        document.head.appendChild(s);
      };
      next(0);
      setTimeout(() => no(new Error('timeout')), 20000);
    }));
  }

  /* ---------- עזרים ---------- */
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const M = o => new T.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
  const B = o => new T.MeshBasicMaterial(o);
  function add(o, p) { (p || scene).add(o); return o; }
  function mesh(g, m, p, x, y, z) { const o = add(new T.Mesh(g, m), p); o.position.set(x || 0, y || 0, z || 0); return o; }
  function tex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 4;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (rep) t.repeat.set(rep[0], rep[1]);
    return t;
  }
  function noise(x, w, h, n, a) { for (let i = 0; i < n; i++) { x.fillStyle = (rnd() < .5 ? 'rgba(0,0,0,' : 'rgba(255,240,210,') + (rnd() * a) + ')'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } }
  const lathe = (pts, m, seg) => new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 28), m);

  /* ---------- מרקמים ---------- */
  const TX = {
    stone: (c1, c2, rows) => tex(512, 512, (x, w, h) => {
      x.fillStyle = '#3a2f24'; x.fillRect(0, 0, w, h);
      const rh = h / (rows || 6);
      for (let r = 0; r * rh < h; r++) for (let c = -(r % 2) * 64; c < w; c += 128) {
        x.fillStyle = rnd() < .5 ? c1 : c2; x.globalAlpha = .75 + rnd() * .25;
        x.fillRect(c + 4, r * rh + 4, 120, rh - 8); x.globalAlpha = 1;
      }
      noise(x, w, h, 5000, .18);
    }),
    planks: (c1, c2, n, vert) => tex(512, 512, (x, w, h) => {
      const k = n || 6, s = (vert ? w : h) / k;
      for (let i = 0; i < k; i++) {
        x.fillStyle = i % 2 ? c1 : c2; vert ? x.fillRect(i * s, 0, s, h) : x.fillRect(0, i * s, w, s);
        x.fillStyle = 'rgba(0,0,0,.35)'; vert ? x.fillRect(i * s, 0, 3, h) : x.fillRect(0, i * s, w, 3);
        x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2;
        for (let g = 0; g < 4; g++) { x.beginPath(); const o = s * (.2 + rnd() * .6); if (vert) { x.moveTo(i * s + o, 0); x.bezierCurveTo(i * s + o + 6, h / 3, i * s + o - 6, h * 2 / 3, i * s + o, h); } else { x.moveTo(0, i * s + o); x.bezierCurveTo(w / 3, i * s + o + 6, w * 2 / 3, i * s + o - 6, w, i * s + o); } x.stroke(); }
      }
      noise(x, w, h, 3000, .12);
    }),
    fabric: (c1, c2) => tex(512, 512, (x, w, h) => {
      for (let i = 0; i < 8; i++) {
        const g = x.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
        const c = i % 2 ? c1 : c2; g.addColorStop(0, c); g.addColorStop(.5, '#00000000'); g.addColorStop(1, 'rgba(0,0,0,.25)');
        x.fillStyle = c; x.fillRect(i * 64, 0, 64, h); x.fillStyle = g; x.fillRect(i * 64, 0, 64, h);
      }
      x.fillStyle = 'rgba(230,200,120,.5)'; for (let y = 40; y < h; y += 170) x.fillRect(0, y, w, 6);
      noise(x, w, h, 4000, .1);
    }),
    sand: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#c9a06a'; x.fillRect(0, 0, w, h); noise(x, w, h, 14000, .18); }),
    rock: (c) => tex(512, 512, (x, w, h) => {
      x.fillStyle = c || '#4b4038'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '200,180,150'},${rnd() * .18})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 60, 6 + rnd() * 30, rnd() * 3, 0, 7); x.fill(); }
      noise(x, w, h, 9000, .2);
    }),
    plaster: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#efe2c4'; x.fillRect(0, 0, w, h); noise(x, w, h, 8000, .06); }),
    shelves: () => tex(1024, 512, (x, w, h) => {
      x.fillStyle = '#3b2410'; x.fillRect(0, 0, w, h);
      const cols = ['#7a2e2e', '#2e4a7a', '#2f6a3a', '#7a5a2a', '#5a2e6a', '#8a6a3a', '#3a3a3a', '#6b2b1b'];
      for (let r = 0; r < 4; r++) {
        const y0 = r * 128;
        x.fillStyle = '#5e3b1e'; x.fillRect(0, y0 + 116, w, 12);
        for (let bx = 6; bx < w - 20;) { const bw = 14 + rnd() * 16, bh = 70 + rnd() * 38; x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.fillRect(bx, y0 + 116 - bh, bw, bh); x.fillStyle = 'rgba(230,190,90,.7)'; x.fillRect(bx + 2, y0 + 116 - bh + 10, bw - 4, 3); x.fillRect(bx + 2, y0 + 116 - 16, bw - 4, 3); bx += bw + 2; if (rnd() < .05) bx += 30; }
      }
      x.fillStyle = '#4a2c12'; for (let c = 0; c < w; c += 256) x.fillRect(c, 0, 12, h);
    }),
    rug: () => tex(512, 512, (x, w, h) => {
      const rr = [250, 230, 200, 178, 150, 120, 80, 40], cs = ['#7a1d1d', '#d9a441', '#7a1d1d', '#1f3a6a', '#7a1d1d', '#d9a441', '#1f3a6a', '#d9a441'];
      rr.forEach((r, i) => { x.fillStyle = cs[i]; x.beginPath(); x.arc(256, 256, r, 0, 7); x.fill(); });
      x.strokeStyle = '#f0d58a'; x.lineWidth = 6; x.setLineDash([20, 14]); x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke();
    }),
    sky: (kind) => tex(256, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      if (kind === 'day') { g.addColorStop(0, '#8ec5ff'); g.addColorStop(1, '#e8f4ff'); } else { g.addColorStop(0, '#08122e'); g.addColorStop(1, '#1d2f5a'); }
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (kind === 'moon') { for (let i = 0; i < 60; i++) { x.fillStyle = '#fff'; x.fillRect(rnd() * w, rnd() * h, 2, 2); } x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(170, 80, 34, 0, 7); x.fill(); }
      if (kind === 'rain') { x.strokeStyle = 'rgba(190,210,255,.6)'; x.lineWidth = 2; for (let i = 0; i < 70; i++) { const a = rnd() * w, b = rnd() * h; x.beginPath(); x.moveTo(a, b); x.lineTo(a - 8, b + 22); x.stroke(); } }
      if (kind === 'stars') { for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${.4 + rnd() * .6})`; x.fillRect(rnd() * w, rnd() * h, 2, 2); } }
    }),
    parch: (lines) => tex(256, 192, (x, w, h) => {
      x.fillStyle = '#efdcac'; x.fillRect(0, 0, w, h); noise(x, w, h, 1500, .12);
      x.fillStyle = 'rgba(60,30,10,.55)'; for (let i = 0; i < (lines || 7); i++) x.fillRect(30 + rnd() * 10, 24 + i * 22, w - 70 - rnd() * 40, 5);
    }),
    map: () => tex(256, 192, (x, w, h) => {
      x.fillStyle = '#ead7a6'; x.fillRect(0, 0, w, h); noise(x, w, h, 1500, .12);
      x.strokeStyle = '#7a4a22'; x.lineWidth = 4; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(30, 150); x.bezierCurveTo(80, 60, 150, 170, 215, 50); x.stroke();
      x.setLineDash([]); x.strokeStyle = '#b03a2e'; x.lineWidth = 6; x.beginPath(); x.moveTo(203, 38); x.lineTo(227, 62); x.moveTo(227, 38); x.lineTo(203, 62); x.stroke();
      x.fillStyle = 'rgba(60,120,160,.35)'; x.beginPath(); x.ellipse(70, 60, 40, 22, 0, 0, 7); x.fill();
    }),
    weave: () => tex(256, 256, (x, w, h) => {
      x.fillStyle = '#b8894a'; x.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#d1a663' : '#9a6c34'; x.fillRect(c * 32 + 2, r * 32 + 2, 28, 28); }
    }, [3, 1]),
    glow: () => tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,220,150,.6)'); g.addColorStop(1, 'rgba(255,180,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })
  };

  /* ---------- תוויות ---------- */
  const tagCache = {};
  function tagTex(key) {
    if (tagCache[key]) return tagCache[key];
    return (tagCache[key] = tex(128, 128, (x) => {
      const ok = key === 'ok', lk = key === 'lock';
      x.fillStyle = ok ? '#2f7a3a' : lk ? '#7a2a1a' : '#b8892f'; x.strokeStyle = '#fff'; x.lineWidth = 10;
      x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.stroke();
      if (lk) { x.strokeStyle = '#ffe7a0'; x.lineWidth = 9; x.beginPath(); x.arc(64, 52, 16, Math.PI, 0); x.lineTo(80, 64); x.moveTo(48, 64); x.lineTo(48, 52); x.stroke(); x.fillStyle = '#ffe7a0'; x.fillRect(38, 60, 52, 36); x.fillStyle = '#7a2a1a'; x.beginPath(); x.arc(64, 76, 6, 0, 7); x.fill(); x.fillRect(61, 76, 6, 12); }
      else if (ok) { x.strokeStyle = '#fff'; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(38, 66); x.lineTo(56, 84); x.lineTo(90, 44); x.stroke(); }
      else { x.fillStyle = '#fff'; x.font = '800 66px Assistant, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(key, 64, 70); }
    }));
  }
  function labelTex(text, open) {
    if (window.SAFA) text = SAFA.t(text);
    return tex(512, 128, (x, w, h) => {
      x.fillStyle = open ? 'rgba(29,61,29,.85)' : 'rgba(52,28,8,.85)'; x.strokeStyle = open ? '#bff5bf' : '#e6cc85'; x.lineWidth = 6;
      x.beginPath(); x.moveTo(30, 10); x.arcTo(w - 10, 10, w - 10, h - 10, 24); x.arcTo(w - 10, h - 10, 10, h - 10, 24); x.arcTo(10, h - 10, 10, 10, 24); x.arcTo(10, 10, w - 10, 10, 24); x.closePath(); x.fill(); x.stroke();
      // מנעול מצויר
      const lx = 70, ly = 64; x.strokeStyle = open ? '#bff5bf' : '#ffe7a0'; x.lineWidth = 8;
      x.beginPath(); open ? x.arc(lx + 14, ly - 12, 16, Math.PI, 0) : x.arc(lx, ly - 12, 16, Math.PI, 0); x.stroke();
      x.fillStyle = open ? '#bff5bf' : '#ffe7a0'; x.fillRect(lx - 24, ly - 10, 48, 38);
      x.fillStyle = open ? '#ffffff' : '#ffe7a0'; x.font = '800 54px Assistant, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
      x.fillText(text, 290, 68);
    });
  }
  function sprite(t, sx, sy, p) { const s = add(new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false })), p); s.scale.set(sx, sy, 1); s.renderOrder = 10; return s; }
  function flame(p, x, y, z, s, light) {
    const g = add(new T.Group(), p); g.position.set(x, y, z);
    const f = add(new T.Mesh(new T.ConeGeometry(.045 * s, .16 * s, 10), B({ color: 0xffc040 })), g); f.position.y = .08 * s;
    const glowS = add(new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffa040, blending: T.AdditiveBlending, depthWrite: false, transparent: true })), g);
    glowS.scale.set(.7 * s, .7 * s, 1); glowS.position.y = .08 * s;
    let L = null;
    if (light) { L = add(new T.PointLight(0xffb878, light * .7, 8, 1.8), g); L.position.y = .15; }
    flames.push({ f, glowS, L, base: light || 0, ph: rnd() * 6 });
    return g;
  }
  let glowTex = null;

  /* ---------- חפצים ---------- */
  const SMALL = ['sefer', 'ner', 'megila', 'mapa', 'kufsa', 'shaon', 'pach', 'chanukia'];
  // מוט ישר בין שתי נקודות
  function rod(g, a, b, r, m) {
    const d = new T.Vector3().subVectors(b, a), L = d.length();
    const o = mesh(new T.CylinderGeometry(r, r, L, 10), m, g); o.position.copy(a).addScaledVector(d, .5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o;
  }
  // קנים ישרים באלכסון, וכל הנרות בשורה אחת ובאותו גובה (כשיטת חב"ד, לפי ציור הרמב"ם)
  function lamps(g, xs, top, r, m, shaftTop) {
    rod(g, new T.Vector3(0, 0, 0), new T.Vector3(0, shaftTop || top, 0), r * 1.4, m);
    xs.forEach(x => {
      if (Math.abs(x) > 1e-6) rod(g, new T.Vector3(0, top - Math.abs(x), 0), new T.Vector3(x, top, 0), r, m);
      mesh(new T.CylinderGeometry(r * 2.2, r * 1.3, r * 2.4, 12), m, g, x, top + r * 1.1, 0);
    });
  }
  const gold = () => M({ color: 0xd4a640, metalness: .7, roughness: .35 });
  const OBJ = {
    kad: g => {
      const m = M({ color: 0xb5653a, roughness: .75 }); m.side = T.DoubleSide;
      add(lathe([[0, 0], [.17, 0], [.29, .12], [.35, .35], [.32, .58], [.2, .74], [.12, .8], [.14, .9], [.16, .95], [.12, .95], [.1, .86]], m), g);
      const band = mesh(new T.TorusGeometry(.345, .018, 8, 40), M({ color: 0xf0d8a0 }), g, 0, .42, 0); band.rotation.x = Math.PI / 2;
      [-1, 1].forEach(sd => { const h = mesh(new T.TorusGeometry(.1, .025, 8, 16, Math.PI), m, g, sd * .2, .74, 0); h.rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2; });
      return 1;
    },
    sal: g => {
      const m = M({ map: TX.weave(), side: T.DoubleSide, roughness: .9 });
      mesh(new T.CylinderGeometry(.4, .32, .42, 24, 1, true), m, g, 0, .21, 0);
      mesh(new T.CircleGeometry(.32, 24), m, g, 0, .01, 0).rotation.x = -Math.PI / 2;
      mesh(new T.TorusGeometry(.38, .03, 8, 30, Math.PI), M({ color: 0x8a5a2a }), g, 0, .42, 0);
      mesh(new T.TorusGeometry(.4, .03, 8, 40), M({ color: 0x8a5a2a }), g, 0, .42, 0).rotation.x = Math.PI / 2;
      return .85;
    },
    teiva: g => {
      const wood = M({ map: TX.planks('#6b4423', '#5a3818', 3) }), gm = gold();
      mesh(new T.BoxGeometry(1, .5, .6), wood, g, 0, .25, 0);
      const lid = mesh(new T.CylinderGeometry(.3, .3, 1, 20, 1, false, 0, Math.PI), wood, g, 0, .5, 0); lid.rotation.z = Math.PI / 2; lid.rotation.x = -Math.PI / 2;
      [-.35, .35].forEach(x => { mesh(new T.BoxGeometry(.06, .52, .62), gm, g, x, .25, 0); const b = mesh(new T.CylinderGeometry(.305, .305, .06, 20, 1, false, 0, Math.PI), gm, g, x, .5, 0); b.rotation.z = Math.PI / 2; b.rotation.x = -Math.PI / 2; });
      mesh(new T.BoxGeometry(.14, .16, .03), gm, g, 0, .46, .31);
      return .85;
    },
    kufsa: g => {
      const iron = M({ color: 0x3b4a5a, metalness: .6, roughness: .45 }), gm = gold();
      mesh(new T.BoxGeometry(.5, .36, .38), iron, g, 0, .18, 0);
      mesh(new T.BoxGeometry(.52, .05, .4), M({ color: 0x2a3644, metalness: .6, roughness: .4 }), g, 0, .37, 0);
      mesh(new T.TorusGeometry(.06, .016, 8, 16, Math.PI), gm, g, 0, .27, .22);
      mesh(new T.BoxGeometry(.14, .12, .05), gm, g, 0, .2, .22);
      return .45;
    },
    sefer: g => {
      const cols = [0x7a2e2e, 0x2e4a7a, 0x2f6a3a];
      cols.forEach((c, i) => {
        const cover = M({ color: c }), pages = M({ color: 0xf3e9cf });
        const b = mesh(new T.BoxGeometry(.44 - i * .04, .09, .32 - i * .02), [pages, cover, cover, cover, pages, pages], g, 0, .045 + i * .095, 0); b.rotation.y = (i - 1) * .25;
        mesh(new T.BoxGeometry(.05, .02, .3 - i * .02), gold(), b, -.18 + i * .02, .046, 0);
      });
      return .3;
    },
    ner: g => {
      const m = gold();
      const body = lathe([[0, 0], [.08, 0], [.1, .02], [.13, .06], [.12, .1], [.06, .12], [.03, .13]], m); body.scale.set(1.5, 1, 1); add(body, g);
      mesh(new T.CylinderGeometry(.03, .04, .06, 10), m, g, .2, .09, 0).rotation.z = -.6;
      flame(g, .23, .12, 0, 1.1, .9);
      return .32;
    },
    megila: g => {
      const sg = add(new T.Group(), g); sg.position.y = .05; sg.rotation.x = -Math.PI / 2 + .45;
      mesh(new T.PlaneGeometry(.5, .34), M({ map: TX.parch(6), side: T.DoubleSide }), sg);
      [-.27, .27].forEach(x => { mesh(new T.CylinderGeometry(.04, .04, .38, 14), M({ color: 0xead7a6 }), sg, x, 0, .02); mesh(new T.CylinderGeometry(.015, .015, .5, 8), M({ color: 0x5a3414 }), sg, x, 0, .02); });
      return .25;
    },
    mapa: g => {
      const sg = add(new T.Group(), g); sg.position.set(0, .2, 0); sg.rotation.x = -Math.PI / 2 + .75;
      mesh(new T.PlaneGeometry(.62, .46), M({ map: TX.map(), side: T.DoubleSide }), sg);
      [-.235, .235].forEach(y => { const c = mesh(new T.CylinderGeometry(.025, .025, .64, 10), M({ color: 0xead7a6 }), sg, 0, y, .01); c.rotation.z = Math.PI / 2; });
      mesh(new T.BoxGeometry(.05, .2, .05), M({ color: 0x5a3414 }), g, 0, .1, .12);
      return .38;
    },
    // לוחות הברית מרובעים, בלי קשת למעלה (כשיטת חב"ד)
    luach: g => {
      const sm = M({ color: 0x9c968c, roughness: .95 });
      [-.175, .175].forEach(x => {
        const t = mesh(new T.BoxGeometry(.32, .58, .08), sm, g, x, .41, -.05); t.rotation.x = -.12;
        for (let i = 0; i < 5; i++) mesh(new T.BoxGeometry(.22, .018, .01), M({ color: 0x4a463f }), t, 0, -.2 + i * .09, .045);
      });
      mesh(new T.BoxGeometry(.8, .12, .3), M({ color: 0x6e5d4a, roughness: 1 }), g, 0, .06, 0);
      return .8;
    },
    // חנוכייה: קנים ישרים באלכסון, שמונה הנרות בשורה אחת ובאותו גובה, והשמש באמצע ומעליהם
    chanukia: g => {
      const m = gold(), top = .42, xs = [-3.5, -2.5, -1.5, -.5, .5, 1.5, 2.5, 3.5].map(i => i * .09);
      mesh(new T.CylinderGeometry(.08, .12, .04, 20), m, g, 0, .02, 0);
      lamps(g, xs, top, .012, m, top + .12);
      mesh(new T.CylinderGeometry(.026, .016, .03, 12), m, g, 0, top + .135, 0);
      flame(g, 0, top + .15, 0, .55, .5);
      xs.forEach(x => flame(g, x, top + .03, 0, .45));
      return .62;
    },
    // מנורה: שבעה קנים ישרים באלכסון (לפי ציור הרמב"ם), וכל הנרות באותו גובה
    menora: g => {
      const m = gold(), top = 1.05, xs = [-3, -2, -1, 0, 1, 2, 3].map(i => i * .14);
      mesh(new T.BoxGeometry(.34, .06, .34), m, g, 0, .03, 0);
      mesh(new T.CylinderGeometry(.04, .07, .12, 14), m, g, 0, .12, 0);
      lamps(g, xs, top, .02, m);
      [.45, .62, .8].forEach(y => mesh(new T.SphereGeometry(.035, 12, 10), m, g, 0, y, 0));
      xs.forEach((x, k) => flame(g, x, top + .05, 0, .6, k === 3 ? .6 : 0));
      return 1.2;
    },
    shaon: g => {
      const wood = M({ color: 0x5e3b1e });
      [.02, .58].forEach(y => mesh(new T.CylinderGeometry(.17, .17, .04, 20), wood, g, 0, y, 0));
      for (let i = 0; i < 3; i++) { const a = i * 2.09; mesh(new T.CylinderGeometry(.012, .012, .56, 8), wood, g, Math.cos(a) * .14, .3, Math.sin(a) * .14); }
      add(lathe([[0, .04], [.12, .06], [.13, .16], [.03, .29], [.03, .31], [.13, .44], [.12, .54], [0, .56]], new T.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: .3, roughness: .1 })), g);
      const sand = M({ color: 0xe0b050 });
      mesh(new T.ConeGeometry(.11, .1, 16), sand, g, 0, .09, 0);
      mesh(new T.ConeGeometry(.1, .1, 16), sand, g, 0, .37, 0).rotation.x = Math.PI;
      return .62;
    },
    pach: g => {
      const m = M({ color: 0x6d9ab0, roughness: .5 });
      add(lathe([[0, 0], [.1, 0], [.14, .06], [.15, .16], [.11, .25], [.05, .29], [.05, .34], [.07, .36], [.04, .36]], m), g);
      mesh(new T.TorusGeometry(.06, .015, 8, 14, Math.PI), m, g, .12, .22, 0).rotation.z = -Math.PI / 2;
      mesh(new T.CylinderGeometry(.045, .045, .01, 16), gold(), g, 0, .15, .148).rotation.x = Math.PI / 2;
      return .38;
    }
  };
  /* ---------- עוד 30 חפצים (14.12) ---------- */
  const silver = () => M({ color: 0xd0d0d8, metalness: .75, roughness: .3 });
  const copper = () => M({ color: 0xc27a3e, metalness: .55, roughness: .4 });
  const woodM = c => M({ color: c || 0x8a5a2a, roughness: .8 });
  // משטח עם כתב או ציור (צדקה, דבש, אותיות הסביבון, פני המצפן)
  function textTex(text, bg, fg, w, h, size) {
    return tex(w || 256, h || 128, (x, W, H) => {
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.fillStyle = fg; x.font = `800 ${size || 64}px Assistant, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
      x.fillText(text, W / 2, H / 2 + 4);
    });
  }
  // צינור שמתרחב לאורכו (שופר, פעמון של חצוצרה)
  function horn(g, pts, r0, r1, m) {
    const curve = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2] || 0))), seg = 40, rs = 14;
    const geo = new T.TubeGeometry(curve, seg, 1, rs, false), pos = geo.attributes.position;
    for (let i = 0; i <= seg; i++) {
      const c = curve.getPointAt(i / seg), r = r0 + (r1 - r0) * Math.pow(i / seg, 1.6);
      for (let k = 0; k <= rs; k++) { const n = i * (rs + 1) + k; pos.setXYZ(n, c.x + (pos.getX(n) - c.x) * r, c.y + (pos.getY(n) - c.y) * r, c.z + (pos.getZ(n) - c.z) * r); }
    }
    geo.computeVertexNormals();
    m.side = T.DoubleSide;
    return mesh(geo, m, g);
  }
  Object.assign(OBJ, {
    shofar: g => {
      horn(g, [[-.32, .05], [-.12, .06], [.08, .1], [.22, .2], [.28, .36]], .018, .075, M({ color: 0xe2c597, roughness: .5 }));
      return .4;
    },
    gavia: g => {
      const m = silver(); m.side = T.DoubleSide;
      add(lathe([[0, 0], [.09, 0], [.09, .012], [.03, .03], [.018, .1], [.03, .12], [.018, .14], [.03, .16], [.08, .2], [.09, .32], [.085, .32]], m), g);
      mesh(new T.CircleGeometry(.084, 24), M({ color: 0x6b1530, roughness: .3 }), g, 0, .3, 0).rotation.x = -Math.PI / 2;
      return .33;
    },
    pamotim: g => {
      const m = silver();
      [-.13, .13].forEach(x => {
        const c = add(lathe([[0, 0], [.08, 0], [.08, .015], [.03, .035], [.02, .14], [.035, .16], [.02, .18], [.022, .26], [.05, .275], [.05, .29], [0, .29]], m), g); c.position.x = x;
        mesh(new T.CylinderGeometry(.02, .02, .16, 12), M({ color: 0xfffbe8, roughness: .6 }), g, x, .37, 0);
        flame(g, x, .45, 0, .6, x < 0 ? .5 : 0);
      });
      return .52;
    },
    besamim: g => {
      const m = silver();
      add(lathe([[0, 0], [.08, 0], [.07, .02], [.025, .05], [.025, .1]], m), g);
      const b = mesh(new T.BoxGeometry(.15, .17, .15), [m, m, m, m, m, m], g, 0, .185, 0);
      const dots = M({ color: 0x3a3a44 });
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) [[0, .076], [.076, 0]].forEach(([a, z], s) => { const d = mesh(new T.BoxGeometry(s ? .005 : .025, .025, s ? .025 : .005), dots, b, s ? a : -.045 + c * .045, -.05 + r * .05, s ? -.045 + c * .045 : z); });
      const roof = mesh(new T.ConeGeometry(.12, .13, 4), m, g, 0, .335, 0); roof.rotation.y = Math.PI / 4;
      mesh(new T.CylinderGeometry(.006, .006, .1, 6), m, g, 0, .45, 0);
      mesh(new T.BoxGeometry(.06, .035, .005), gold(), g, .03, .48, 0);
      return .5;
    },
    havdala: g => {
      const m = silver();
      add(lathe([[0, 0], [.1, 0], [.1, .015], [.05, .03], [.045, .07], [0, .07]], m), g);
      mesh(new T.CylinderGeometry(.04, .04, .32, 16), M({ color: 0xfbf6ea }), g, 0, .23, 0);
      const blue = M({ color: 0x3b6fb0 });
      [0, Math.PI].forEach(o => { const pts = []; for (let t = 0; t <= 1; t += .05) { const a = o + t * Math.PI * 6; pts.push(V(Math.cos(a) * .041, .08 + t * .3, Math.sin(a) * .041)); } mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .012, 6, false), blue, g); });
      flame(g, 0, .39, 0, 1.4, .7);
      return .52;
    },
    netla: g => {
      const m = M({ color: 0xc0c0c8, metalness: .7, roughness: .35, side: T.DoubleSide });
      add(lathe([[0, 0], [.1, 0], [.105, .02], [.12, .26], [.115, .26]], m), g);
      mesh(new T.CircleGeometry(.112, 24), M({ color: 0x7fb0dc, roughness: .2 }), g, 0, .23, 0).rotation.x = -Math.PI / 2;
      [-1, 1].forEach(sd => { const h = mesh(new T.TorusGeometry(.055, .012, 8, 16, Math.PI), m, g, sd * .12, .15, 0); h.rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2; });
      return .27;
    },
    tzedaka: g => {
      const m = M({ color: 0x2f6b3a, roughness: .5, metalness: .2 });
      const face = M({ map: tex(256, 320, (x, W, H) => { x.fillStyle = '#2f6b3a'; x.fillRect(0, 0, W, H); x.fillStyle = '#e6cc85'; x.fillRect(30, 110, 196, 100); x.fillStyle = '#2f4a1f'; x.font = '800 64px Assistant, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('צדקה', 128, 164); }) });
      mesh(new T.BoxGeometry(.22, .28, .15), [m, m, m, m, face, m], g, 0, .14, 0);
      mesh(new T.BoxGeometry(.1, .01, .02), M({ color: 0x111111 }), g, 0, .285, 0);
      const coin = mesh(new T.CylinderGeometry(.03, .03, .008, 20), gold(), g, 0, .31, 0); coin.rotation.x = Math.PI / 2;
      return .34;
    },
    sevivon: g => {
      const sg = add(new T.Group(), g); sg.rotation.z = .12;
      const side = l => M({ map: textTex(l, '#3b6fb0', '#ffd86b', 128, 128, 96) }), plain = M({ color: 0x3b6fb0 });
      mesh(new T.BoxGeometry(.16, .16, .16), [side('נ'), side('ג'), plain, plain, side('ה'), side('ש')], sg, 0, .17, 0);
      const tip = mesh(new T.ConeGeometry(.113, .09, 4), plain, sg, 0, .045, 0); tip.rotation.x = Math.PI; tip.rotation.y = Math.PI / 4;
      mesh(new T.CylinderGeometry(.018, .018, .09, 10), woodM(), sg, 0, .29, 0);
      return .34;
    },
    raashan: g => {
      mesh(new T.CylinderGeometry(.018, .018, .22, 10), woodM(0x7a4a22), g, 0, .11, 0);
      mesh(new T.CylinderGeometry(.045, .045, .04, 12), M({ color: 0xe6cc85 }), g, 0, .24, 0).rotation.x = Math.PI / 2;
      const arm = mesh(new T.BoxGeometry(.26, .08, .06), M({ color: 0xc0392b }), g, .1, .26, 0);
      mesh(new T.BoxGeometry(.2, .02, .062), M({ color: 0xffd86b }), arm, 0, 0, 0);
      return .32;
    },
    etrog: g => {
      const e = mesh(new T.SphereGeometry(.1, 24, 16), M({ color: 0xf2cf2a, roughness: .7 }), g, 0, .085, 0); e.scale.set(1.45, .85, .95);
      mesh(new T.ConeGeometry(.012, .05, 8), M({ color: 0x6b4a2a }), g, .16, .095, 0).rotation.z = -Math.PI / 2;
      mesh(new T.CylinderGeometry(.01, .01, .03, 8), M({ color: 0x5a7a2a }), g, -.155, .085, 0).rotation.z = Math.PI / 2;
      const pad = mesh(new T.CylinderGeometry(.2, .2, .012, 24), M({ color: 0x2f6b3a, roughness: 1 }), g, 0, .006, 0);
      return .18;
    },
    rimon: g => {
      const m = M({ color: 0xb3202a, roughness: .5 });
      const b = mesh(new T.SphereGeometry(.12, 24, 16), m, g, 0, .12, 0); b.scale.y = .92;
      add(lathe([[.03, 0], [.04, .02], [.025, .04], [.035, .06], [.03, .06]], M({ color: 0x8e1a22, side: T.DoubleSide })), g).position.y = .22;
      return .29;
    },
    dvash: g => {
      const jar = M({ color: 0xf0a91e, roughness: .25, transparent: true, opacity: .92 });
      const label = M({ map: textTex('דבש', '#fff3c4', '#8a4a0a', 256, 128, 72), transparent: true, opacity: .97 });
      mesh(new T.CylinderGeometry(.09, .09, .2, 24), jar, g, 0, .1, 0);
      const l = mesh(new T.CylinderGeometry(.0915, .0915, .08, 24, 1, true, -.7, 1.4), label, g, 0, .1, 0);
      mesh(new T.CylinderGeometry(.097, .097, .04, 24), M({ color: 0xc0392b }), g, 0, .22, 0);
      return .25;
    },
    kaara: g => {
      const m = silver();
      add(lathe([[0, 0], [.2, 0], [.26, .02], [.3, .05], [.29, .05], [.24, .025], [0, .025]], m), g);
      const cols = [0x6aa84f, 0xf3efe4, 0xe8e0c8, 0x7a4a22, 0x6aa84f, 0xc9a06a];
      cols.forEach((c, k) => { const a = k * Math.PI / 3; const d = mesh(new T.CylinderGeometry(.045, .045, .02, 16), M({ color: c }), g, Math.cos(a) * .16, .04, Math.sin(a) * .16); });
      const egg = mesh(new T.SphereGeometry(.03, 14, 10), M({ color: 0xfffdf6 }), g, 0, .06, 0); egg.scale.y = 1.3;
      return .1;
    },
    kinor: g => {
      const w = woodM(0x8a5a2a);
      mesh(new T.BoxGeometry(.5, .14, .12), woodM(0x7a4a22), g, 0, .07, 0);
      [-1, 1].forEach(sd => mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(sd * .2, .12, 0), V(sd * .3, .4, 0), V(sd * .24, .62, 0), V(sd * .28, .74, 0)]), 20, .025, 8, false), w, g));
      rod(g, V(-.32, .66, 0), V(.32, .66, 0), .022, woodM(0x6b4423));
      const str = M({ color: 0xe6cc85, metalness: .5 });
      [-.15, -.075, 0, .075, .15].forEach(x => rod(g, V(x, .14, .03), V(x * 1.2, .66, .03), .004, str));
      return .76;
    },
    chatzotzra: g => {
      const m = silver();
      [-.07, .07].forEach((z, k) => {
        const t = add(new T.Group(), g); t.position.set(0, .05, z); t.rotation.y = k ? .18 : -.18;
        rod(t, V(-.34, 0, 0), V(.22, 0, 0), .014, m);
        const bell = mesh(new T.CylinderGeometry(.075, .016, .16, 18, 1, true), m, t, .3, 0, 0); bell.rotation.z = Math.PI / 2; bell.material.side = T.DoubleSide;
        mesh(new T.CylinderGeometry(.02, .016, .04, 10), m, t, -.36, 0, 0).rotation.z = Math.PI / 2;
        [-.15, .05].forEach(x => mesh(new T.CylinderGeometry(.02, .02, .025, 10), m, t, x, 0, 0).rotation.z = Math.PI / 2);
      });
      return .13;
    },
    kanan: g => {
      const m = copper(); m.side = T.DoubleSide;
      add(lathe([[0, 0], [.11, 0], [.14, .08], [.14, .17], [.1, .26], [.065, .32], [.075, .37], [.07, .37]], m), g);
      const sp = mesh(new T.ConeGeometry(.03, .14, 10, 1, true), m, g, -.1, .33, 0); sp.rotation.z = Math.PI / 2 + .6;
      const h = mesh(new T.TorusGeometry(.09, .016, 8, 16, Math.PI), m, g, .13, .22, 0); h.rotation.z = -Math.PI / 2;
      mesh(new T.TorusGeometry(.141, .008, 6, 30), gold(), g, 0, .13, 0).rotation.x = Math.PI / 2;
      return .4;
    },
    chavit: g => {
      const w = M({ map: TX.planks('#9a6230', '#8a5628', 8, true), roughness: .85 });
      add(lathe([[0, 0], [.27, 0], [.31, .15], [.33, .32], [.31, .49], [.27, .64], [0, .64]], w, 24), g);
      const iron = M({ color: 0x4a4a4a, metalness: .6, roughness: .5 });
      [[.08, .29], [.56, .29], [.2, .325], [.44, .325]].forEach(([y, r]) => mesh(new T.TorusGeometry(r, .012, 6, 36), iron, g, 0, y, 0).rotation.x = Math.PI / 2);
      return .64;
    },
    paamon: g => {
      const m = gold(); m.side = T.DoubleSide;
      add(lathe([[.16, 0], [.15, .02], [.12, .07], [.09, .16], [.07, .22], [0, .235]], m), g);
      mesh(new T.SphereGeometry(.03, 12, 10), M({ color: 0x8a6a1e, metalness: .6 }), g, 0, .03, 0);
      mesh(new T.CylinderGeometry(.02, .025, .14, 10), woodM(0x7a4a22), g, 0, .3, 0);
      mesh(new T.SphereGeometry(.035, 12, 10), woodM(0x7a4a22), g, 0, .38, 0);
      return .42;
    },
    moznayim: g => {
      const m = gold();
      mesh(new T.BoxGeometry(.22, .03, .16), m, g, 0, .015, 0);
      rod(g, V(0, .03, 0), V(0, .5, 0), .012, m);
      rod(g, V(-.26, .5, 0), V(.26, .5, 0), .01, m);
      mesh(new T.SphereGeometry(.022, 10, 8), m, g, 0, .5, 0);
      [-.24, .24].forEach(x => {
        [0, 2.09, 4.19].forEach(a => rod(g, V(x, .5, 0), V(x + Math.cos(a) * .08, .2, Math.sin(a) * .08), .003, m));
        mesh(new T.CylinderGeometry(.095, .07, .025, 20), m, g, x, .19, 0);
      });
      return .52;
    },
    matzpen: g => {
      const m = M({ color: 0xc9962a, metalness: .6, roughness: .35 });
      mesh(new T.CylinderGeometry(.15, .15, .045, 32), m, g, 0, .0225, 0);
      const faceT = tex(256, 256, (x, w, h) => {
        x.fillStyle = '#f3efe4'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
        x.strokeStyle = '#6b5420'; x.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; x.beginPath(); x.moveTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.lineTo(128 + Math.cos(a) * (i % 4 ? 104 : 92), 128 + Math.sin(a) * (i % 4 ? 104 : 92)); x.stroke(); }
        x.fillStyle = '#c0392b'; x.beginPath(); x.moveTo(128, 28); x.lineTo(146, 128); x.lineTo(110, 128); x.fill();
        x.fillStyle = '#34495e'; x.beginPath(); x.moveTo(128, 228); x.lineTo(146, 128); x.lineTo(110, 128); x.fill();
        x.fillStyle = '#6b5420'; x.beginPath(); x.arc(128, 128, 10, 0, 7); x.fill();
      });
      mesh(new T.CircleGeometry(.13, 32), M({ map: faceT }), g, 0, .046, 0).rotation.x = -Math.PI / 2;
      mesh(new T.TorusGeometry(.03, .008, 6, 16), m, g, 0, .03, -.17);
      return .06;
    },
    zchuchit: g => {
      const sg = add(new T.Group(), g); sg.position.y = .33; sg.rotation.x = -.35;
      mesh(new T.TorusGeometry(.11, .016, 10, 36), M({ color: 0x2c3e50, metalness: .4, roughness: .4 }), sg, 0, 0, 0);
      mesh(new T.CircleGeometry(.105, 32), new T.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: .35, roughness: .05, metalness: .2, side: T.DoubleSide }), sg);
      rod(sg, V(0, -.12, 0), V(0, -.3, 0), .02, woodM(0x5a3414));
      return .45;
    },
    kolmus: g => {
      add(lathe([[0, 0], [.08, 0], [.09, .04], [.075, .08], [.035, .095], [.035, .12], [0, .12]], M({ color: 0x1d2530, roughness: .2, metalness: .3 })), g);
      const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.06, .18, .02, .36); s.quadraticCurveTo(-.03, .18, 0, 0);
      const f = add(new T.Group(), g); f.position.set(0, .11, 0); f.rotation.z = -.4;
      mesh(new T.ShapeGeometry(s, 12), M({ color: 0xf7f3ea, side: T.DoubleSide }), f);
      rod(f, V(0, -.04, 0), V(.02, .36, 0), .004, M({ color: 0xa5a5b0 }));
      return .44;
    },
    globus: g => {
      const w = woodM(0x6b4423);
      mesh(new T.CylinderGeometry(.09, .11, .03, 20), w, g, 0, .015, 0);
      rod(g, V(0, .03, 0), V(0, .12, 0), .015, w);
      const earth = tex(256, 128, (x, W, H) => {
        x.fillStyle = '#3b7dc4'; x.fillRect(0, 0, W, H); x.fillStyle = '#6aa84f';
        [[40, 40, 28, 18], [70, 80, 16, 26], [130, 36, 34, 16], [150, 78, 22, 20], [210, 50, 26, 22], [200, 100, 18, 10]].forEach(([a, b, c, d]) => { x.beginPath(); x.ellipse(a, b, c, d, .4, 0, 7); x.fill(); });
      });
      const ball = mesh(new T.SphereGeometry(.16, 28, 20), M({ map: earth, roughness: .6 }), g, 0, .3, 0); ball.rotation.z = .4;
      const mer = mesh(new T.TorusGeometry(.18, .008, 6, 40, Math.PI * 1.2), gold(), g, 0, .3, 0); mer.rotation.set(0, Math.PI / 2, .4 + Math.PI * .9);
      return .48;
    },
    panas: g => {
      const d = M({ color: 0x2f2f2f, metalness: .5, roughness: .5 });
      mesh(new T.BoxGeometry(.2, .03, .2), d, g, 0, .015, 0);
      mesh(new T.BoxGeometry(.17, .22, .17), new T.MeshStandardMaterial({ color: 0xfff0c0, transparent: true, opacity: .3, roughness: .1 }), g, 0, .14, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mesh(new T.BoxGeometry(.015, .22, .015), d, g, a * .085, .14, b * .085));
      const roof = mesh(new T.ConeGeometry(.15, .1, 4), d, g, 0, .3, 0); roof.rotation.y = Math.PI / 4;
      mesh(new T.TorusGeometry(.035, .008, 6, 16), d, g, 0, .38, 0);
      flame(g, 0, .08, 0, .9, .9);
      return .42;
    },
    ilkut: g => {
      const b = M({ color: 0x2a6bb0, roughness: .7 }), b2 = M({ color: 0x3b82cc, roughness: .7 });
      mesh(new T.BoxGeometry(.38, .46, .16), b, g, 0, .23, 0);
      const flap = mesh(new T.BoxGeometry(.39, .2, .02), b2, g, 0, .36, .085);
      mesh(new T.BoxGeometry(.06, .05, .01), M({ color: 0xe6cc85, metalness: .5 }), g, 0, .27, .098);
      mesh(new T.BoxGeometry(.26, .12, .05), b2, g, 0, .1, .1);
      const h = mesh(new T.TorusGeometry(.06, .012, 8, 16, Math.PI), M({ color: 0x173f6b }), g, 0, .46, 0);
      return .52;
    },
    kadur: g => {
      const t = tex(256, 128, (x, W, H) => { x.fillStyle = '#e74c3c'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffff'; x.fillRect(0, 54, W, 20); x.fillStyle = '#f1c40f'; [32, 96, 160, 224].forEach(a => x.fillRect(a - 8, 0, 16, H)); });
      mesh(new T.SphereGeometry(.17, 28, 20), M({ map: t, roughness: .45 }), g, 0, .17, 0).rotation.z = .5;
      return .34;
    },
    atzits: g => {
      const pot = M({ color: 0xc0643a, roughness: .9, side: T.DoubleSide });
      add(lathe([[0, 0], [.13, 0], [.17, .26], [.19, .27], [.19, .31], [.165, .31], [.16, .29]], pot), g);
      mesh(new T.CircleGeometry(.16, 24), M({ color: 0x4a3020 }), g, 0, .28, 0).rotation.x = -Math.PI / 2;
      const leaf = M({ color: 0x3f8f3a, roughness: .7, side: T.DoubleSide }), stem = M({ color: 0x255a22 });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, h = .45 + (i % 3) * .14, r = .06 + (i % 2) * .05;
        rod(g, V(0, .28, 0), V(Math.cos(a) * r, h, Math.sin(a) * r), .008, stem);
        const l = mesh(new T.SphereGeometry(.07, 12, 8), leaf, g, Math.cos(a) * (r + .04), h + .03, Math.sin(a) * (r + .04)); l.scale.set(.45, 1.2, .12); l.rotation.set(Math.sin(a) * .6, -a, Math.cos(a) * .6);
      }
      return .82;
    },
    sulam: g => {
      const w = woodM(0x8a5a2a), w2 = woodM(0xa06a35);
      [-1, 1].forEach(sd => { rod(g, V(sd * .26, 0, .3), V(sd * .17, 1.4, 0), .025, w); rod(g, V(sd * .26, 0, -.3), V(sd * .17, 1.4, 0), .025, w); });
      for (let i = 0; i < 5; i++) { const t = (i + .7) / 6, x = .26 - .09 * t; rod(g, V(-x, t * 1.4, .3 - .3 * t), V(x, t * 1.4, .3 - .3 * t), .018, w2); }
      mesh(new T.BoxGeometry(.4, .04, .12), w2, g, 0, 1.42, 0);
      return 1.45;
    },
    dli: g => {
      const m = M({ color: 0x9aa8b3, metalness: .25, roughness: .5, side: T.DoubleSide });
      add(lathe([[0, 0], [.14, 0], [.18, .32], [.175, .32]], m), g);
      mesh(new T.CircleGeometry(.17, 24), M({ color: 0x5d8fc4, roughness: .15 }), g, 0, .28, 0).rotation.x = -Math.PI / 2;
      [.08, .24].forEach(y => mesh(new T.TorusGeometry(.15 + y * .12, .008, 6, 30), M({ color: 0x4a5560, metalness: .6 }), g, 0, y, 0).rotation.x = Math.PI / 2);
      const h = mesh(new T.TorusGeometry(.18, .008, 6, 30, Math.PI), M({ color: 0x4a5560, metalness: .6 }), g, 0, .32, 0); h.rotation.y = .4;
      return .5;
    },
    shida: g => {
      const w = woodM(0x8a5a2a), f = woodM(0xa06a35), knob = M({ color: 0xe6cc85, metalness: .6 });
      mesh(new T.BoxGeometry(.8, .62, .4), w, g, 0, .37, 0);
      mesh(new T.BoxGeometry(.86, .04, .44), f, g, 0, .7, 0);
      [.18, .37, .56].forEach(y => { mesh(new T.BoxGeometry(.72, .16, .02), f, g, 0, y, .205); [-.18, .18].forEach(x => mesh(new T.SphereGeometry(.02, 10, 8), knob, g, x, y, .225)); });
      [[-.36, -.17], [.36, -.17], [-.36, .17], [.36, .17]].forEach(([x, z]) => mesh(new T.BoxGeometry(.05, .06, .05), w, g, x, .03, z));
      return .72;
    }
  });
  SMALL.push('shofar', 'gavia', 'pamotim', 'besamim', 'havdala', 'netla', 'tzedaka', 'sevivon', 'raashan', 'etrog', 'rimon', 'dvash', 'kaara', 'chatzotzra', 'kanan', 'paamon', 'moznayim', 'matzpen', 'zchuchit', 'kolmus', 'globus', 'panas');
  function pedestal(g, stone) {
    if (stone) { mesh(new T.CylinderGeometry(.34, .4, .74, 18), M({ map: TX.stone('#8a7861', '#76664f', 3) }), g, 0, .37, 0); return .74; }
    const wood = M({ map: TX.planks('#7a4a22', '#6b4423', 2) });
    mesh(new T.BoxGeometry(.9, .06, .62), wood, g, 0, .72, 0);
    [[-.4, -.26], [.4, -.26], [-.4, .26], [.4, .26]].forEach(([x, z]) => mesh(new T.BoxGeometry(.06, .7, .06), wood, g, x, .35, z));
    return .75;
  }

  // חפץ משלי: התמונה שהמורה העלה, עומדת על הבסיס
  function ownObj(g, src) {
    const S = .62, pl = mesh(new T.PlaneGeometry(S, S), B({ transparent: true, alphaTest: .05, side: T.DoubleSide, toneMapped: false }), g, 0, S / 2 + .02, 0);
    pl.visible = false;   // עד שהתמונה נטענת
    const im = new Image();
    im.onload = () => {
      // מציירים קודם על משטח רגיל: כך גם ציור SVG (בלי גודל משלו) נכנס כמו תמונה
      const svg = /^data:image\/svg/.test(src), w0 = svg ? 512 : im.naturalWidth || 512, h0 = svg ? 512 : im.naturalHeight || 512, k = Math.min(1, 512 / Math.max(w0, h0));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
      const x = c.getContext('2d');
      try { x.drawImage(im, 0, 0, c.width, c.height); x.getImageData(0, 0, 1, 1); } catch (e) { pl.material.color.set(0xd4a640); pl.visible = true; return; }
      pl.visible = true;
      const t = new T.CanvasTexture(c); t.anisotropy = 4;
      pl.material.map = t; pl.material.needsUpdate = true;
      const a = c.width / c.height;
      if (a >= 1) { pl.scale.set(1, 1 / a, 1); pl.position.y = S / a / 2 + .02; } else pl.scale.set(a, 1, 1);
    };
    im.src = src;
    return S + .02;
  }

  // חפץ מדגם של צורות פשוטות (מהבינה המלאכותית): בונים, ומקטינים כך שייכנס למקום של חפץ רגיל
  function modelParts(m) {
    const h = new T.Group(), D2R = Math.PI / 180;   // נבנה לבד, כדי שהמידות יחושבו בלי המקום שלו בחדר
    m.forEach(x => {
      const D = Olamot.dims(x);
      if (x.s === 'w') { mesh(new T.PlaneGeometry(D.w, D.h), wordMat(x), h, x.p[0], x.p[1], x.p[2]); return; }
      const mat = M({ color: x.c, metalness: x.m ? .65 : 0, roughness: x.m ? .35 : .75 });
      if (x.e) { mat.emissive = new T.Color(x.c); mat.emissiveIntensity = .65; }
      const geo = x.s === 'g' ? polyGeo(x, D) : x.s === 'b' ? new T.BoxGeometry(D.w, D.h, D.dp) : x.s === 'c' ? new T.CylinderGeometry(D.rt, D.rb, D.h, 28) : x.s === 'k' ? new T.ConeGeometry(D.rb, D.h, 28) : x.s === 's' ? new T.SphereGeometry(D.r, 24, 16) : new T.TorusGeometry(D.R, D.t, 12, 36);
      const o = mesh(geo, mat, h, x.p[0], x.p[1], x.p[2]);
      if (x.r) o.rotation.set(x.r[0] * D2R, x.r[1] * D2R, x.r[2] * D2R);
    });
    h.updateMatrixWorld(true);
    return h;
  }
  // צורה חופשית (צורה g): קווי המתאר מקבלים עובי
  function polyGeo(x, D) {
    const shapes = x.q.map(l => { const s = new T.Shape(); for (let i = 0; i < l.length; i += 2) s[i ? 'lineTo' : 'moveTo'](l[i], l[i + 1]); return s; });
    const geo = new T.ExtrudeGeometry(shapes, { depth: D.dp, bevelEnabled: false }); geo.translate(0, 0, -D.dp / 2);
    return geo;
  }
  // כיתוב קצר על חפץ (לוח מזרח, לוח שנה...)
  function wordMat(x) {
    const t = tex(256, 128, (c, w, h) => {
      c.fillStyle = x.c; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
      let f = 118; do { c.font = `900 ${f}px "Frank Ruhl Libre", serif`; f -= 6; } while (c.measureText(x.t).width > w * .98 && f > 20);
      c.fillText(x.t, w / 2, h / 2);
    });
    return B({ map: t, transparent: true, toneMapped: false });
  }
  function modelObj(g, m) {
    const h = modelParts(m);
    const box = new T.Box3().setFromObject(h), sz = new T.Vector3(), c = new T.Vector3(); box.getSize(sz); box.getCenter(c);
    const k = Math.min(1, .95 / Math.max(.01, sz.x, sz.z), 1.5 / Math.max(.01, sz.y));
    h.scale.setScalar(k); h.position.set(-c.x * k, -box.min.y * k, -c.z * k); g.add(h);
    return sz.y * k;
  }

  /* ---------- דלתות ---------- */
  function archShape(w, h) { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return s; }
  function buildDoor(type, g) {
    const d = { g, type, open: 0, target: 0 };
    const inner = B({ color: 0x120a04 });
    if (type === 'flap') {
      const s = new T.Shape(); s.moveTo(-.8, 0); s.lineTo(.8, 0); s.lineTo(0, 2.4); s.lineTo(-.8, 0);
      d.hole = mesh(new T.ShapeGeometry(s), B({ map: TX.sky('stars') }), g, 0, 0, -.02);
      const fab = M({ map: TX.fabric('#a8572b', '#8f4a1f'), side: T.DoubleSide });
      d.leaves = [-1, 1].map(sd => {
        const p = add(new T.Group(), g); p.position.set(sd * .8, 0, 0);
        const t = new T.Shape(); t.moveTo(0, 0); t.lineTo(-sd * .8, 0); t.lineTo(-sd * .8, 2.4); t.lineTo(0, 0);
        mesh(new T.ShapeGeometry(t), fab, p, 0, 0, .01); p.userData.sd = sd; return p;
      });
      d.top = 2.6;
    } else if (type === 'rock') {
      d.hole = mesh(new T.CircleGeometry(1, 32), inner, g, 0, 1.05, -.02);
      const b = mesh(new T.SphereGeometry(1.05, 24, 16), M({ map: TX.rock('#6a5d52') }), g, 0, 1.05, .15); b.scale.z = .35;
      d.leaves = [b]; d.top = 2.4;
    } else {
      const stone = type === 'stone';
      const fr = archShape(1.9, 2.75), hole = archShape(1.4, 2.5); fr.holes.push(hole);
      mesh(new T.ExtrudeGeometry(fr, { depth: .2, bevelEnabled: false, curveSegments: 20 }), M({ map: TX.stone('#9a8a70', '#857559', 3), color: stone ? 0xbbb0a0 : 0xd8c8a8 }), g, 0, 0, -.1);
      d.hole = mesh(new T.ShapeGeometry(archShape(1.4, 2.5), 20), inner, g, 0, 0, -.04);
      const p = add(new T.Group(), g); p.position.set(-.7, 0, 0);
      const leafMat = M({ map: TX.planks(stone ? '#4a3a2a' : '#7a4a22', stone ? '#3e3022' : '#6b4423', 4, true) });
      const leafGeo = new T.ExtrudeGeometry(archShape(1.36, 2.46), { depth: .07, bevelEnabled: false, curveSegments: 20 });
      leafGeo.translate(.68, 0, 0);
      add(new T.Mesh(leafGeo, leafMat), p).position.z = -.03;
      [.5, 1.7].forEach(y => mesh(new T.BoxGeometry(1.3, .07, .02), M({ color: 0x2a2a2a, metalness: .6, roughness: .5 }), p, .68, y, .05));
      mesh(new T.TorusGeometry(.07, .015, 8, 20), gold(), p, 1.15, 1.15, .06);
      d.leaves = [p]; d.top = 2.95;
    }
    return d;
  }
  function setDoor(open, text) {
    if (!door) return;
    const key = (open ? 'o' : 'c') + text;
    if (door.key !== key) {
      door.key = key;
      if (door.label) { door.label.material.map.dispose(); door.g.remove(door.label); }
      door.label = sprite(labelTex(open ? 'הדלת פתוחה' : text, open), 1.5, .375, door.g); door.label.position.y = door.top + .05;
    }
    door.target = open ? 1 : 0;
  }
  function doorStep(dt) {
    if (!door) return;
    door.open += (door.target - door.open) * Math.min(1, dt * 2.2);
    const o = door.open;
    if (door.type === 'flap') door.leaves.forEach(p => { p.rotation.y = p.userData.sd * o * 1.3; });
    else if (door.type === 'rock') { const b = door.leaves[0]; b.position.x = o * 1.9; b.rotation.z = -o * 2.2; }
    else door.leaves[0].rotation.y = -o * 1.75;
    door.hole.material.color.setRGB(.07 + o * .93, .04 + o * .84, .02 + o * .6);
  }

  /* ---------- העולמות ---------- */
  function lights(hemi, sky, ground) { add(new T.HemisphereLight(sky || 0xf0e0c8, ground || 0x3a2a1a, hemi * 1.5)); add(new T.AmbientLight(0xffffff, .12)); }
  function torchAt(a, h) {
    const g = add(new T.Group()); const rr = R - .15; g.position.set(Math.sin(a) * rr, h, -Math.cos(a) * rr); g.rotation.y = -a;
    mesh(new T.CylinderGeometry(.04, .03, .45, 8), M({ color: 0x4a2b12 }), g, 0, 0, .12).rotation.x = .4;
    mesh(new T.CylinderGeometry(.09, .05, .14, 10), M({ color: 0x2a2a2a, metalness: .6 }), g, 0, .22, .2);
    flame(g, 0, .28, .2, 1.8, 1.5);
  }
  function windowAt(a, y, w, h, kind) {
    const g = add(new T.Group()); const rr = R - .06; g.position.set(Math.sin(a) * rr, y, -Math.cos(a) * rr); g.rotation.y = -a;
    mesh(new T.PlaneGeometry(w, h), B({ map: TX.sky(kind) }), g);
    const f = M({ color: 0x4a2c12 });
    mesh(new T.BoxGeometry(w + .16, .1, .1), f, g, 0, h / 2, .03); mesh(new T.BoxGeometry(w + .16, .1, .1), f, g, 0, -h / 2, .03);
    mesh(new T.BoxGeometry(.1, h, .1), f, g, -w / 2, 0, .03); mesh(new T.BoxGeometry(.1, h, .1), f, g, w / 2, 0, .03); mesh(new T.BoxGeometry(.05, h, .05), f, g, 0, 0, .03);
    if (kind === 'day') { const L = add(new T.PointLight(0xdfeeff, .6, 8, 1.5), g); L.position.z = 1; }
  }
  function walls(mat, h, y0) { const m = mesh(new T.CylinderGeometry(R, R, h, 48, 1, true), mat, null, 0, (y0 || 0) + h / 2, 0); m.material.side = T.BackSide; return m; }
  function floor(mat) { mesh(new T.CircleGeometry(R, 48), mat).rotation.x = -Math.PI / 2; }
  function ceil(mat, h) { const c = mesh(new T.CircleGeometry(R, 48), mat, null, 0, h, 0); c.rotation.x = Math.PI / 2; }
  function dome(mat, y0, hy) { const d = mesh(new T.SphereGeometry(R, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat, null, 0, y0, 0); d.scale.y = hy / R; d.material.side = T.BackSide; }
  function hangingLamp(y, light) {
    mesh(new T.CylinderGeometry(.008, .008, 1.2, 6), M({ color: 0x222222 }), null, 0, y + .6, -.8);
    const b = mesh(new T.CylinderGeometry(.14, .22, .16, 12, 1, true), M({ color: 0xb8892f, metalness: .6, roughness: .4, side: T.DoubleSide }), null, 0, y, -.8);
    flame(b, 0, -.02, 0, 1.3, light);
  }

  const WORLD3 = {
    ohel(w) {
      walls(M({ map: TX.fabric('#7a2f1c', '#a8572b') }), 2.6).material.map.repeat.set(6, 1);
      const cone = mesh(new T.ConeGeometry(R, 2.8, 48, 1, true), M({ map: TX.fabric('#6a2817', '#93491f'), side: T.BackSide }), null, 0, 4, 0); cone.material.map.wrapS = T.RepeatWrapping; cone.material.map.repeat.set(6, 1);
      floor(M({ map: TX.sand(), roughness: 1 }));
      mesh(new T.CircleGeometry(2.7, 48), M({ map: TX.rug(), roughness: 1 }), null, 0, .01, 0).rotation.x = -Math.PI / 2;
      [0.9, 2.3, -2.3, -0.9].forEach(a => mesh(new T.CylinderGeometry(.07, .08, 4.2, 10), M({ color: 0x5a3414 }), null, Math.sin(a) * 4.6, 2.1, -Math.cos(a) * 4.6));
      lights(.55, 0xd8a070, 0x3a2010); hangingLamp(3.2, 1.8);
      return { door: 'flap' };
    },
    lishka() {
      walls(M({ map: TX.stone('#7b6a55', '#8d7a62') }), 4.2).material.map.repeat.set(8, 1.4);
      floor(M({ map: (() => { const t = TX.stone('#5e5245', '#6b5d4e', 4); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); return t; })() }));
      ceil(M({ map: TX.planks('#3e2a18', '#4a3220', 6) }), 4.2);
      for (let i = -3; i <= 3; i++) mesh(new T.BoxGeometry(.22, .22, 12), M({ color: 0x3a2410 }), null, i * 1.6, 4.05, 0);
      [-2.6, -1.4, 1.4, 2.6].forEach(a => { const p = mesh(new T.CylinderGeometry(.32, .36, 4.2, 18), M({ map: TX.stone('#a08c70', '#8e7c62', 8) }), null, Math.sin(a) * 5.3, 2.1, -Math.cos(a) * 5.3); p.material.map.repeat.set(2, 3); p.material.map.wrapS = p.material.map.wrapT = T.RepeatWrapping; });
      lights(.35); [-.5, .5, -1.9, 1.9].forEach(a => torchAt(a, 2.2));
      return { door: 'stone', stoneBase: true };
    },
    sifriya() {
      walls(M({ map: TX.shelves() }), 3.6).material.map.repeat.set(7, 1); walls(M({ color: 0x3b2410 }), .8, 3.6);
      floor(M({ map: (() => { const t = TX.planks('#6b4423', '#5e3b1e', 8); t.repeat.set(4, 4); return t; })() }));
      ceil(M({ color: 0x2a180a }), 4.4);
      windowAt(Math.PI, 2.2, 1.4, 1.8, 'moon');
      lights(.45, 0xc8a070); hangingLamp(3.2, 1.7); [-1.2, 1.2].forEach(a => torchAt(a, 2.4));
      return { door: 'wood' };
    },
    meara() {
      const wall = walls(M({ map: TX.rock('#4b4038') }), 3.2); wall.material.map.repeat.set(6, 1.5);
      const pos = wall.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) { const k = 1 - (.04 + rnd() * .1); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
      wall.geometry.computeVertexNormals();
      dome(M({ map: TX.rock('#3d342e') }), 3.2, 2);
      floor(M({ map: (() => { const t = TX.rock('#3a3029'); t.repeat.set(4, 4); return t; })() }));
      const sm = M({ color: 0x5a4d42, roughness: 1 });
      for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 1.5 + rnd() * 3.8, h = .3 + rnd() * .9; mesh(new T.ConeGeometry(.08 + rnd() * .12, h, 8), sm, null, Math.sin(a) * r, 3.2 + (1 - r / R) * 1.4 - h / 2, -Math.cos(a) * r).rotation.x = Math.PI; }
      for (let i = 0; i < 8; i++) { const a = 2.4 + rnd() * 1.5, h = .3 + rnd() * .6; mesh(new T.ConeGeometry(.12 + rnd() * .1, h, 8), sm, null, Math.sin(a) * 5, h / 2, -Math.cos(a) * 5); }
      scene.fog = new T.FogExp2(0x0a0806, .06);
      lights(.3, 0x8aa0c0, 0x100a06); [-.55, .55, -2, 2].forEach(a => torchAt(a, 1.9));
      return { door: 'rock', stoneBase: true };
    },
    teiva() {
      walls(M({ map: TX.planks('#6b4423', '#7a4a22', 8) }), 2.8).material.map.repeat.set(6, 1);
      dome(M({ map: TX.planks('#5e3b1e', '#6b4423', 10) }), 2.8, 2.2);
      for (let i = 0; i < 6; i++) { const rib = mesh(new T.TorusGeometry(R - .05, .07, 6, 40, Math.PI), M({ color: 0x3e2410 }), null, 0, 2.8, 0); rib.rotation.y = i * Math.PI / 6; rib.scale.y = 2.2 / R; }
      floor(M({ map: (() => { const t = TX.planks('#5e3b1e', '#6b4423', 8); t.repeat.set(4, 4); return t; })() }));
      const straw = M({ color: 0xc9a44a, roughness: 1 });
      [2.6, 3.4, -2.8].forEach(a => { const h = mesh(new T.SphereGeometry(.7, 16, 10), straw, null, Math.sin(a) * 4.6, .15, -Math.cos(a) * 4.6); h.scale.y = .4; });
      windowAt(Math.PI * .8, 2, .9, .7, 'rain');
      lights(.5, 0xc89a60); hangingLamp(3, 1.9);
      return { door: 'wood' };
    },
    beitmidrash() {
      walls(M({ map: TX.planks('#6b4423', '#5e3b1e', 4, true) }), 1.2).material.map.repeat.set(16, 1);
      walls(M({ map: TX.plaster() }), 3.2, 1.2);
      floor(M({ map: (() => { const t = TX.planks('#a0703e', '#8f6234', 8); t.repeat.set(4, 4); return t; })() }));
      ceil(M({ map: TX.plaster() }), 4.4);
      [Math.PI, Math.PI * .72, -Math.PI * .72].forEach(a => windowAt(a, 2.5, 1.1, 1.7, 'day'));
      [2.2, -2.2].forEach(a => { const g = add(new T.Group()); g.position.set(Math.sin(a) * 5.4, 0, -Math.cos(a) * 5.4); g.rotation.y = -a; mesh(new T.BoxGeometry(1.8, 2.6, .5), [M({ color: 0x4a2c12 }), M({ color: 0x4a2c12 }), M({ color: 0x4a2c12 }), M({ color: 0x4a2c12 }), M({ map: TX.shelves() }), M({ color: 0x4a2c12 })], g, 0, 1.3, 0); });
      const wood = M({ color: 0x7a4a22 });
      [-1, 1].forEach(sd => { const g = add(new T.Group()); g.position.set(sd * 1.4, 0, 3.6); mesh(new T.BoxGeometry(1.8, .06, .7), wood, g, 0, .76, 0); [[-.8, -.3], [.8, -.3], [-.8, .3], [.8, .3]].forEach(([x, z]) => mesh(new T.BoxGeometry(.06, .76, .06), wood, g, x, .38, z)); mesh(new T.BoxGeometry(1.8, .05, .3), wood, g, 0, .45, .65); });
      lights(.7, 0xfff4e0, 0x6a5040);
      const ch = mesh(new T.TorusGeometry(.6, .03, 8, 32), M({ color: 0xb8892f, metalness: .6, roughness: .4 }), null, 0, 3.4, -.5); ch.rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) { const a = i * 1.047; flame(null, Math.cos(a) * .6, 3.45, -.5 + Math.sin(a) * .6, .9, i % 2 ? 0 : .6); }
      return { door: 'wood' };
    }
  };

  // חדר שהבינה המלאכותית ציירה: הציור עוטף את הקירות. החצי שמלפנים כמו בציור, והחצי שמאחור כמו במראה,
  // כדי שלא יהיה תפר. הרצפה והתקרה בצבעים שלוקחים מהציור עצמו
  // מקום שהוא ציור שלם (bricha-parashot.js)
  const picUrl = w => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">${w.bg()}</svg>`);
  function drawnWorld(src, dr) {
    const WH = 4.6;
    const half = front => mesh(new T.CylinderGeometry(R, R, WH, 48, 1, true, front ? Math.PI / 2 : Math.PI * 1.5, Math.PI), B({ color: 0x8a7a66, side: T.BackSide, toneMapped: false }), null, 0, WH / 2, 0);
    const fw = half(true), bw = half(false);
    const fl = M({ color: 0x6b5d4e, roughness: .95 }), cl = M({ color: 0x2a2018 });
    floor(fl); ceil(cl, WH);
    lights(.75, 0xfff4e0, 0x6a5040); hangingLamp(3.6, 1.6);
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = 1600; c.height = 900;
      const x = c.getContext('2d');
      try { x.drawImage(im, 0, 0, 1600, 900); x.getImageData(0, 0, 1, 1); } catch (e) { return; }
      // צבע ממוצע של פס בציור
      const avg = (y0, y1) => { const d = x.getImageData(0, y0, 1600, y1 - y0).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 64) { if (d[i + 3] < 128) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return n ? new T.Color(r / n / 255, g / n / 255, b / n / 255) : null; };
      const w = document.createElement('canvas'); w.width = 1600; w.height = 610;
      // ציור חשוך מאוד (מרתף, מערה) מבהירים קצת, כדי שיהיה אפשר לראות את החדר בתלת־מימד
      const wa = avg(0, 600), lum = wa ? .3 * wa.r + .59 * wa.g + .11 * wa.b : 1, wx = w.getContext('2d');
      if (lum < .32 && 'filter' in wx) wx.filter = `brightness(${Math.min(1.9, .36 / Math.max(.05, lum)).toFixed(2)})`;
      wx.drawImage(c, 0, 0, 1600, 610, 0, 0, 1600, 610);
      [fw, bw].forEach((m, i) => {
        const t = new T.CanvasTexture(w); t.anisotropy = 4;
        if (!i) { t.wrapS = T.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; }   // מלפנים: שמאל הציור משמאל
        m.material.map = t; m.material.color.set(0xffffff); m.material.needsUpdate = true;
      });
      const f = avg(700, 900), top = avg(0, 40);
      if (f) {   // רצפה בצבע של הציור, עם נקודות בהירות וכהות
        const g = document.createElement('canvas'); g.width = g.height = 512; const q = g.getContext('2d');
        q.fillStyle = '#' + f.getHexString(); q.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 1500; i++) { q.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.12)'; q.beginPath(); q.ellipse(rnd() * 512, rnd() * 512, 1 + rnd() * 5, 1 + rnd() * 2.4, rnd() * 3, 0, 7); q.fill(); }
        const t = new T.CanvasTexture(g); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); fl.map = t; fl.color.set(0xffffff); fl.needsUpdate = true;
      }
      if (top) cl.color.copy(top).multiplyScalar(.6);
    };
    im.src = src;
    return { door: dr || 'wood' };
  }

  /* ---------- עוד 20 עולמות (bricha-tosafot.js): נבנים מתיאור קצר w.w3 ----------
     walls = סוג הקיר (או pano = נוף מסביב), floor = הרצפה, top = תקרה, כיפה או שמיים, props = רהיטים וקישוטים לאורך הקיר */
  const TX2 = {
    grass: () => tex(512, 512, (x, w, h) => { x.fillStyle = '#5f8f3a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < .5 ? 'rgba(30,70,20,.35)' : 'rgba(170,210,90,.3)'; x.fillRect(rnd() * w, rnd() * h, 2, 4 + rnd() * 5); } }),
    tiles: (c1, c2) => tex(512, 512, (x, w, h) => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? c1 : c2; x.fillRect(c * 64, r * 64, 64, 64); } x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); } noise(x, w, h, 3000, .06); }),
    marble: (c) => tex(512, 512, (x, w, h) => { x.fillStyle = c || '#e9e4da'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,110,100,.25)'; for (let i = 0; i < 18; i++) { x.lineWidth = 1 + rnd() * 3; x.beginPath(); let px = rnd() * w, py = 0; x.moveTo(px, py); while (py < h) { px += (rnd() - .5) * 60; py += 20 + rnd() * 30; x.lineTo(px, py); } x.stroke(); } }),
    brick: (c1, c2) => tex(512, 512, (x, w, h) => { x.fillStyle = '#d8cbb4'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -(r % 2) * 32; c < w; c += 64) { x.fillStyle = rnd() < .5 ? c1 : c2; x.fillRect(c + 3, r * 32 + 3, 58, 26); } noise(x, w, h, 4000, .12); }),
    // נוף מסביב: שמיים, ונוף רחוק בקו האופק (גבעות, ים, עצים, בתים, הרים או דיונות)
    pano: (o) => tex(2048, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h * .7), night = o.sky === 'night', dusk = o.sky === 'dusk';
      g.addColorStop(0, night ? '#0a1430' : dusk ? '#4a3a78' : '#7fb8ee'); g.addColorStop(1, night ? '#24365e' : dusk ? '#f0a060' : '#dff0ff');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (night) { for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,240,${.3 + rnd() * .7})`; x.fillRect(rnd() * w, rnd() * h * .55, 2, 2); } x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(w * .3, 80, 36, 0, 7); x.fill(); }
      else if (!dusk) { x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 9; i++) { const cx = rnd() * w, cy = 40 + rnd() * 110; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(cx + k * 26 - 50, cy + (k % 2) * 8, 40, 20, 0, 0, 7); x.fill(); } } }
      const base = h * .62, far = o.far || 'hills', fc = o.farc || (night ? '#1c2a40' : '#6f9a5a');
      x.fillStyle = fc; x.beginPath(); x.moveTo(0, h);
      if (far === 'sea') { x.fillStyle = night ? '#16294a' : '#3d7fb8'; x.fillRect(0, base, w, h - base); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 120; i++) x.fillRect(rnd() * w, base + rnd() * (h - base) * .6, 20 + rnd() * 40, 3); }
      else {
        for (let X = 0; X <= w; X += 16) {
          let Y = base;
          if (far === 'hills') Y = base - 40 - Math.sin(X / 160) * 30 - Math.sin(X / 47) * 10;
          else if (far === 'mountains') Y = base - 60 - Math.abs(((X / 260) % 2) - 1) * 150 - Math.sin(X / 33) * 8;
          else if (far === 'dunes') Y = base - 20 - Math.sin(X / 210) * 34;
          else if (far === 'trees') Y = base - 50 - Math.abs(Math.sin(X / 38)) * 70 - Math.sin(X / 13) * 8;
          else if (far === 'houses') Y = base - 40 - (Math.floor(X / 120) % 3) * 40 - (X % 120 < 60 ? (X % 120) : 120 - X % 120) * .6;
          x.lineTo(X, Y);
        }
        x.lineTo(w, h); x.closePath(); x.fill();
        if (far === 'houses') { x.fillStyle = night ? '#ffd56a' : 'rgba(40,30,20,.5)'; for (let i = 0; i < 70; i++) x.fillRect(rnd() * w, base - 20 - rnd() * 90, 10, 14); }
      }
      x.fillStyle = o.ground || (night ? '#203018' : '#6a8f40'); x.fillRect(0, base + 30, w, h);
    })
  };
  // רהיטים וקישוטים: נבנים בזווית a (ברדיאנים) ובמרחק d מהמרכז
  function at(a, d) { const g = add(new T.Group()); g.position.set(Math.sin(a) * d, 0, -Math.cos(a) * d); g.rotation.y = -a; return g; }
  const PROPS = {
    barrels(a) { const g = at(a, 5.1), m = M({ map: TX.planks('#7a4a22', '#6b4423', 6, true) }), ring = M({ color: 0x333333, metalness: .5 }); [[-.45, 0], [.45, 0], [0, -.5]].forEach(([x, z]) => { mesh(new T.CylinderGeometry(.36, .36, .95, 18), m, g, x, .48, z); [.2, .76].forEach(y => mesh(new T.TorusGeometry(.365, .025, 6, 24), ring, g, x, y, z).rotation.x = Math.PI / 2); }); },
    columns(a) { const g = at(a, 5.3), m = M({ map: TX2.marble('#ece6dc') }); mesh(new T.CylinderGeometry(.3, .34, 4.4, 20), m, g, 0, 2.2, 0); mesh(new T.BoxGeometry(.9, .2, .9), m, g, 0, .1, 0); mesh(new T.BoxGeometry(.9, .2, .9), m, g, 0, 4.3, 0); },
    tree(a) { const g = at(a, 5.2); mesh(new T.CylinderGeometry(.14, .2, 1.6, 10), M({ color: 0x5a3a1a }), g, 0, .8, 0); const lf = M({ color: 0x3f7a2e }); mesh(new T.SphereGeometry(.9, 14, 10), lf, g, 0, 2.1, 0); mesh(new T.SphereGeometry(.6, 12, 8), lf, g, .5, 2.5, .1); mesh(new T.SphereGeometry(.6, 12, 8), lf, g, -.5, 2.4, -.1); },
    pine(a) { const g = at(a, 5.2); mesh(new T.CylinderGeometry(.1, .14, 1, 8), M({ color: 0x4a2c12 }), g, 0, .5, 0); const lf = M({ color: 0x1f4a2a }); [[1.1, 1.3, 1.2], [.85, 1.1, 2], [.55, .9, 2.7]].forEach(([r, h, y]) => mesh(new T.ConeGeometry(r, h, 12), lf, g, 0, y, 0)); },
    hay(a) { const g = at(a, 5); const m = M({ color: 0xd9b45a, roughness: 1 }); mesh(new T.BoxGeometry(1.2, .6, .7), m, g, 0, .3, 0); mesh(new T.BoxGeometry(1.2, .6, .7), m, g, .3, .9, 0); },
    desk(a) { const g = at(a, 4.9), wd = M({ color: 0x8a5a2a }); mesh(new T.BoxGeometry(1.1, .05, .6), wd, g, 0, .74, 0); [[-.5, -.25], [.5, -.25], [-.5, .25], [.5, .25]].forEach(([x, z]) => mesh(new T.BoxGeometry(.05, .74, .05), wd, g, x, .37, z)); mesh(new T.BoxGeometry(.45, .05, .4), wd, g, 0, .45, .6); },
    board(a) { const g = at(a, R - .08); mesh(new T.BoxGeometry(2.6, 1.3, .06), M({ color: 0x5a3a1a }), g, 0, 1.8, 0); mesh(new T.PlaneGeometry(2.4, 1.1), M({ color: 0x1f4a32, roughness: .95 }), g, 0, 1.8, .04).rotation.y = Math.PI; },
    stall(a) { const g = at(a, 5); mesh(new T.BoxGeometry(1.6, .9, .7), M({ map: TX.planks('#8a5a2a', '#7a4a22', 4) }), g, 0, .45, 0); const aw = mesh(new T.BoxGeometry(1.8, .06, 1), M({ map: tex(128, 128, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#c0392b' : '#f2e6c8'; x.fillRect(i * 16, 0, 16, 128); } }) }), g, 0, 2, .2); aw.rotation.x = -.25; [-.8, .8].forEach(x => mesh(new T.CylinderGeometry(.03, .03, 2, 6), M({ color: 0x4a2c12 }), g, x, 1, .55)); [-.4, 0, .4].forEach((x, i) => mesh(new T.SphereGeometry(.13, 10, 8), M({ color: [0xe67e22, 0xc0392b, 0x27ae60][i] }), g, x, 1, 0)); },
    rail(a) { const g = at(a, R - .4), m = M({ color: 0x6b4423 }); mesh(new T.BoxGeometry(2.4, .08, .08), m, g, 0, 1, 0); for (let i = -2; i <= 2; i++) mesh(new T.BoxGeometry(.07, 1, .07), m, g, i * .55, .5, 0); },
    mast() { mesh(new T.CylinderGeometry(.16, .2, 7, 12), M({ color: 0x6b4423 }), null, 0, 3.5, 2.2); mesh(new T.PlaneGeometry(2.4, 2.6), M({ color: 0xf2ead6, side: T.DoubleSide }), null, 0, 4.4, 2.05); },
    table(a, d) { const g = at(a || Math.PI, d || 3.2), wd = M({ color: 0x7a4a22 }); mesh(new T.BoxGeometry(1.8, .06, 1), M({ color: 0xffffff }), g, 0, .78, 0); [[-.8, -.4], [.8, -.4], [-.8, .4], [.8, .4]].forEach(([x, z]) => mesh(new T.BoxGeometry(.06, .76, .06), wd, g, x, .38, z)); [-.25, .25].forEach(x => { mesh(new T.CylinderGeometry(.04, .05, .3, 10), M({ color: 0xd9d9e0, metalness: .6 }), g, x, .96, 0); flame(g, x, 1.16, 0, .7, x < 0 ? .5 : 0); }); },
    gold(a) { const g = at(a, 4.9), m = M({ color: 0xd4a640, metalness: .8, roughness: .3 }); for (let i = 0; i < 14; i++) mesh(new T.CylinderGeometry(.09, .09, .03, 14), m, g, (rnd() - .5) * 1.2, .02 + Math.floor(i / 5) * .03, (rnd() - .5) * .6); mesh(new T.ConeGeometry(.5, .5, 16), m, g, 0, .25, -.2); },
    scope() { const g = at(0.0001, 0); g.position.set(1.6, 0, 1.6); const m = M({ color: 0xb8892f, metalness: .6, roughness: .4 }); mesh(new T.CylinderGeometry(.1, .14, 1.6, 14), m, g, 0, 1.6, 0).rotation.x = .9; [0, 2.1, 4.2].forEach(r => { const l = mesh(new T.CylinderGeometry(.03, .03, 1.3, 6), M({ color: 0x4a2c12 }), g, Math.sin(r) * .3, .62, Math.cos(r) * .3); l.rotation.set(Math.cos(r) * .25, 0, -Math.sin(r) * .25); }); },
    bench(a) { const g = at(a, 5), m = M({ color: 0x7a4a22 }); mesh(new T.BoxGeometry(1.6, .06, .4), m, g, 0, .45, 0); mesh(new T.BoxGeometry(1.6, .4, .05), m, g, 0, .75, -.2); [-.7, .7].forEach(x => mesh(new T.BoxGeometry(.06, .45, .4), m, g, x, .22, 0)); },
    oven(a) { const g = at(a, R - .6); mesh(new T.BoxGeometry(1.4, 1.2, .9), M({ map: TX2.brick('#a0522d', '#8b4513') }), g, 0, .6, 0); const f = mesh(new T.CircleGeometry(.3, 16, 0, Math.PI), B({ color: 0xff9a3a }), g, 0, .45, .46); flame(g, 0, .5, .4, 1, 1.2); return f; },
    jars(a) { const g = at(a, R - .3); mesh(new T.BoxGeometry(2, .06, .4), M({ color: 0x6b4423 }), g, 0, 1.6, 0); [-.7, -.35, 0, .35, .7].forEach((x, i) => mesh(new T.CylinderGeometry(.11, .13, .3, 12), M({ color: [0xa8d8e8, 0xb5652f, 0xd4a640, 0x7a9a5a, 0xc0392b][i], transparent: i === 0, opacity: i === 0 ? .7 : 1 }), g, x, 1.78, 0)); },
    tools(a) { const g = at(a, R - .1); mesh(new T.PlaneGeometry(2.2, 1.2), M({ color: 0x8a6a3a }), g, 0, 1.8, 0).rotation.y = Math.PI; [-.8, -.3, .2, .7].forEach((x, i) => mesh(new T.BoxGeometry(i % 2 ? .08 : .32, i % 2 ? .6 : .08, .05), M({ color: 0x555555, metalness: .6 }), g, x, 1.8, .05)); mesh(new T.BoxGeometry(2.2, .9, .8), M({ map: TX.planks('#8a5a2a', '#7a4a22', 4) }), g, 0, .45, .6); },
    lamppost(a) { const g = at(a, 5); mesh(new T.CylinderGeometry(.06, .09, 3, 10), M({ color: 0x222222, metalness: .5 }), g, 0, 1.5, 0); const b = mesh(new T.BoxGeometry(.3, .4, .3), M({ color: 0xffe9a8, emissive: 0xffd36a, emissiveIntensity: .8 }), g, 0, 3.1, 0); const L = add(new T.PointLight(0xffd9a0, .7, 7, 1.5), g); L.position.y = 3; return b; },
    rocks(a) { const g = at(a, 5), m = M({ map: TX.rock('#7a6e60') }); [[0, .5, .6], [.7, .35, .4], [-.6, .3, .35]].forEach(([x, y, r]) => { const k = mesh(new T.SphereGeometry(r, 10, 8), m, g, x, y * .8, 0); k.scale.y = .8; }); },
    reeds(a) { const g = at(a, 5.3), m = M({ color: 0x6a8a3a }); for (let i = 0; i < 14; i++) { const h = .8 + rnd() * 1; const r = mesh(new T.CylinderGeometry(.015, .02, h, 5), m, g, (rnd() - .5) * 1.4, h / 2, (rnd() - .5) * .4); r.rotation.z = (rnd() - .5) * .3; } },
    fire() { const g = add(new T.Group()); g.position.set(0, 0, 1.8); const m = M({ color: 0x5a3414 }); [0, 1.05, 2.1].forEach(r => { const l = mesh(new T.CylinderGeometry(.07, .07, .9, 8), m, g, 0, .1, 0); l.rotation.set(Math.PI / 2, r, 0); }); flame(g, 0, .3, 0, 3, 2); },
    beams() { const m = M({ color: 0x5a3414 }); for (let i = -3; i <= 3; i++) { const b = mesh(new T.BoxGeometry(.2, .2, 12.5), m, null, i * 1.6, 3.3, 0); b.rotation.x = 0; } [-1, 1].forEach(sd => { const r = mesh(new T.BoxGeometry(12.5, .22, .22), m, null, 0, 2.2, sd * 3); r.rotation.z = 0; }); },
    shelf(a) { const g = at(a, R - .35); mesh(new T.BoxGeometry(2, 2.6, .5), [M({ color: 0x4a2c12 }), M({ color: 0x4a2c12 }), M({ color: 0x4a2c12 }), M({ color: 0x4a2c12 }), M({ map: TX.shelves() }), M({ color: 0x4a2c12 })], g, 0, 1.3, 0); },
    rug() { mesh(new T.CircleGeometry(2.4, 40), M({ map: TX.rug(), roughness: 1 }), null, 0, .01, 0).rotation.x = -Math.PI / 2; },
    carpet() { mesh(new T.PlaneGeometry(1.6, 9), M({ color: 0x8a1d1d, roughness: 1 }), null, 0, .012, 0).rotation.x = -Math.PI / 2; },
    water() { const m = mesh(new T.RingGeometry(R - 1.2, R + 6, 48, 1, Math.PI * .6, Math.PI * .8), M({ color: 0x3d7fb8, roughness: .2, metalness: .3 }), null, 0, .03, 0); m.rotation.x = -Math.PI / 2; }
  };
  function specWorld(w) {
    const o = w.w3, wh = o.wh || 3.6;
    const ftex = { planks: () => { const t = TX.planks(o.fc ? o.fc[0] : '#8a5a2a', o.fc ? o.fc[1] : '#7a4a22', 8); t.repeat.set(4, 4); return t; }, stone: () => { const t = TX.stone(o.fc ? o.fc[0] : '#7b6a55', o.fc ? o.fc[1] : '#6b5d4e', 4); t.repeat.set(5, 5); return t; },
      sand: () => TX.sand(), grass: () => { const t = TX2.grass(); t.repeat.set(5, 5); return t; }, tiles: () => { const t = TX2.tiles(o.fc ? o.fc[0] : '#e8e0cc', o.fc ? o.fc[1] : '#9a3a2a'); t.repeat.set(4, 4); return t; },
      marble: () => { const t = TX2.marble(o.fc ? o.fc[0] : '#efe8dc'); t.repeat.set(3, 3); return t; }, rock: () => { const t = TX.rock(o.fc ? o.fc[0] : '#4b4038'); t.repeat.set(4, 4); return t; } };
    const wtex = { stone: () => TX.stone(o.wc ? o.wc[0] : '#a8957c', o.wc ? o.wc[1] : '#8f7c65'), planks: () => TX.planks(o.wc ? o.wc[0] : '#7a4a22', o.wc ? o.wc[1] : '#6b4423', 8, !!o.vert), plaster: () => TX.plaster(), fabric: () => TX.fabric(o.wc ? o.wc[0] : '#7a2f1c', o.wc ? o.wc[1] : '#a8572b'),
      rock: () => TX.rock(o.wc ? o.wc[0] : '#4b4038'), shelves: () => TX.shelves(), brick: () => TX2.brick(o.wc ? o.wc[0] : '#a0522d', o.wc ? o.wc[1] : '#8b4513'), marble: () => TX2.marble(o.wc ? o.wc[0] : '#ece6dc'), tiles: () => TX2.tiles(o.wc ? o.wc[0] : '#e8e0cc', o.wc ? o.wc[1] : '#3a6a8a') };
    if (o.walls === 'pano') {
      const t = TX2.pano(o.pano || {}); t.wrapS = T.RepeatWrapping; t.repeat.set(2, 1);
      const pw = walls(B({ map: t, toneMapped: false }), 9, -1); pw.scale.set(1.6, 1, 1.6);
      const sky = o.pano && o.pano.sky === 'night' ? 0x0a1430 : o.pano && o.pano.sky === 'dusk' ? 0x4a3a78 : 0x7fb8ee;
      const d = mesh(new T.SphereGeometry(R * 1.56, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2), B({ color: sky, side: T.BackSide, toneMapped: false }), null, 0, 7.6, 0); d.scale.y = .5;
      const gr = mesh(new T.CircleGeometry(R * 1.6, 48), M({ color: o.pano && o.pano.ground || 0x6a8f40, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.y = -.01;
    } else {
      const wm = walls(M({ map: (wtex[o.walls] || wtex.stone)() }), wh); wm.material.map.repeat.set(o.wrep || 7, 1);
      if (o.lower) { const lw = walls(M({ map: (wtex[o.lower] || wtex.planks)() }), 1.1); lw.material.map.repeat.set(14, 1); lw.scale.set(.992, 1, .992); } // קצת לפני הקיר, שלא יהבהב
    }
    if (o.floor) floor(M({ map: (ftex[o.floor] || ftex.planks)(), roughness: .95 }));
    const top = o.top || (o.walls === 'pano' ? 'none' : 'ceil');
    if (top === 'ceil') ceil(M({ color: o.tc || 0x3a2614 }), wh);
    else if (top === 'plaster') ceil(M({ map: TX.plaster() }), wh);
    else if (top === 'dome') dome(M({ color: o.tc || 0x2a2018, side: T.BackSide }), wh, 2.4);
    else if (top === 'stars') dome(B({ map: TX.sky('stars'), side: T.BackSide }), wh, 3);
    else if (/^sky/.test(top)) dome(B({ map: TX.sky(top.split(':')[1] || 'day'), side: T.BackSide, toneMapped: false }), wh, 4);
    else if (top === 'cone') { const c = mesh(new T.ConeGeometry(R, 2.6, 48, 1, true), M({ color: o.tc || 0x6a3a1a, side: T.BackSide }), null, 0, wh + 1.3, 0); c.material.side = T.BackSide; }
    else if (top === 'schach') { ceil(M({ color: 0x2f5a22, roughness: 1 }), wh); const m = M({ color: 0x3f7a2e }); for (let i = 0; i < 40; i++) { const b = mesh(new T.CylinderGeometry(.02, .03, 3 + rnd() * 3, 5), m, null, (rnd() - .5) * 9, wh - .08, (rnd() - .5) * 9); b.rotation.set(Math.PI / 2, 0, rnd() * 3); } }
    else if (top === 'attic') { const m = M({ map: TX.planks('#6b4423', '#5e3b1e', 8) }); [-1, 1].forEach(sd => { const r = mesh(new T.PlaneGeometry(13, 5), m, null, 0, wh + 1.2, sd * 1.8); r.rotation.x = sd * -1.05 + (sd > 0 ? Math.PI : 0); r.material.side = T.DoubleSide; }); }
    (o.win || []).forEach(x => windowAt(x[0], x[1], x[2], x[3], x[4]));
    (o.props || []).forEach(x => { const [n, a, d] = Array.isArray(x) ? x : [x]; if (PROPS[n]) PROPS[n](a, d); });
    const L = o.light || [.6, 0xfff0d8, 0x5a4030];
    lights(L[0], L[1], L[2]);
    if (o.lamp === 'hang') hangingLamp(o.lampY || 3, 1.7);
    (o.torches || []).forEach(a => torchAt(a, 2.1));
    if (o.sun) { const sl = add(new T.DirectionalLight(0xfff4dc, .9)); sl.position.set(3, 8, 2); }
    if (o.fog) scene.fog = new T.FogExp2(o.fogc || 0x0a0806, o.fog);
    return { door: w.door, stoneBase: !!o.stoneBase };
  }

  /* ---------- בניית החדר ---------- */
  const azOf = x => (x - 800) / 720 * 2.6;
  const distOf = y => 2.3 + Math.max(0, Math.min(1, (840 - y) / 660)) * 2.5;
  function dispose() {
    if (!scene) return;
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { if (m.map && !Object.values(tagCache).includes(m.map)) m.map.dispose(); m.dispose(); });
    });
  }
  /* ---------- חפצים על הקיר ועל התקרה ----------
     מוצאים בקיר מקום פנוי (לא על חלון, לפיד, ארון או דלת), קרוב ככל האפשר למקום שלו בציור */
  const BUSY = {   // [זווית, חצי רוחב] של מה שכבר יש על הקיר בעולמות הראשונים
    ohel: [[.9, .1], [2.3, .1], [-2.3, .1], [-.9, .1]], lishka: [[-2.6, .12], [-1.4, .12], [1.4, .12], [2.6, .12], [-.5, .08], [.5, .08], [-1.9, .08], [1.9, .08]],
    sifriya: [[Math.PI, .2], [-1.2, .08], [1.2, .08]], meara: [[-.55, .08], [.55, .08], [-2, .08], [2, .08]], teiva: [[Math.PI * .8, .15]],
    beitmidrash: [[Math.PI, .15], [Math.PI * .72, .15], [-Math.PI * .72, .15], [2.2, .2], [-2.2, .2]]
  };
  const PROPW = { shelf: .22, stall: .22, tree: .25, pine: .25, columns: .12, board: .28, jars: .2, tools: .24, lamppost: .08, oven: .16, table: 0 };
  function busyOf(w) {
    if (!w.w3) return BUSY[w.id] || [];
    const o = w.w3, out = [];
    (o.props || []).forEach(x => { if (Array.isArray(x) && PROPW[x[0]]) out.push([x[1], PROPW[x[0]]]); });
    (o.win || []).forEach(x => out.push([x[0], x[2] / 2 / R + .03]));
    (o.torches || []).forEach(a => out.push([a, .08]));
    return out;
  }
  function freeAngle(a, half, busy) {
    let best = a, cost = 1e9;
    for (let i = 0; i <= 60; i++) for (const sd of i ? [1, -1] : [1]) {
      const b = wrap(a + sd * i * .025);
      const c = i * .025 * .25 + busy.reduce((s, q) => s + Math.max(0, q[1] + half - Math.abs(wrap(b - q[0]))), 0) * 4;
      if (c < cost - 1e-6) { cost = c; best = b; }
    }
    return best;
  }
  // גובה התקרה במקום מסוים (בשביל החבל)
  function ceilAt(w, drawn, d, z) {
    if (drawn) return 4.6;
    if (!w.w3) return { ohel: 2.6 + 2.8 * (1 - d / R), lishka: 4.2, sifriya: 4.4, meara: 4.7, teiva: 4.5, beitmidrash: 4.4 }[w.id] || 4.2;
    const h = w.w3.wh || 3.6, t = w.w3.top || 'ceil';
    return t === 'dome' ? h + 1.9 : t === 'stars' ? h + 2.4 : t === 'cone' ? h + 2.6 * (1 - d / R) : t === 'attic' ? 4.25 - .578 * Math.abs(z) : h;
  }
  function mounted(p, m, r, busy) {
    const w = r.w, drawn = !!r.bg || !!w.pic, ceil = m === 'ceil', low = m === 'low';
    const openW = !drawn && Olamot.openWall(w), openC = !drawn && Olamot.openSky(w);
    const wh = drawn ? 4.6 : openW ? 9 : w.w3 ? w.w3.wh || 3.6 : { ohel: 2.6, lishka: 4.2, sifriya: 4.4, meara: 3.2, teiva: 2.8, beitmidrash: 4.4 }[w.id] || 4;
    const inner = new T.Group(), own = p.kind === 'own', model = own ? Olamot.modelOk(p.omodel) : Olamot.MODELS[p.kind];
    let h;
    if (model) h = modelParts(model); else { h = new T.Group(); ownObj(h, p.oimg); h.updateMatrixWorld(true); }
    const box = new T.Box3().setFromObject(h), sz = new T.Vector3(), c = new T.Vector3(); box.getSize(sz); box.getCenter(c);
    // מרכזים את החפץ. חפץ קיר: הגב שלו צמוד לקיר
    const big = low ? 1.75 : 1.25, k = Math.min(low ? 1.35 : 1.5, big / Math.max(.05, sz.x, sz.y));
    h.scale.setScalar(k); h.position.set(-c.x * k, -c.y * k, ceil ? -c.z * k : -box.min.z * k); add(h, inner);
    const W = sz.x * k, H = sz.y * k, half = W / 2 / R;
    let a = azOf(p.pos[0]), d, y;
    const g = add(new T.Group());
    if (ceil) {
      d = 3.2;
      const top = openC ? 3.1 : ceilAt(w, drawn, d, -Math.cos(a) * d);
      y = Math.min(top - .12, 3.05) - H / 2; if (!openC) y = Math.min(y, top - .62); // שגם העיגול הזוהר לא ייכנס לתקרה
      const m1 = M({ color: 0x4a3a2a });
      if (openC) {
        const wd = M({ color: 0x6b4423 });
        mesh(new T.CylinderGeometry(.05, .07, top + .2, 10), wd, g, -W / 2 - .2, (top + .2) / 2, -.1);
        mesh(new T.BoxGeometry(W / 2 + .35, .08, .08), wd, g, -W / 4 - .05, top + .1, -.1);
      }
      const cy = y + H / 2, L = Math.max(.05, top + (openC ? .1 : 0) - cy);
      mesh(new T.CylinderGeometry(.012, .012, L, 6), m1, g, 0, cy + L / 2, 0);
      if (!openC) mesh(new T.CylinderGeometry(.06, .08, .05, 12), M({ color: 0x3a3a3a, metalness: .5 }), g, 0, top - .02, 0);
    } else {
      d = openW ? 4.7 : w.id === 'meara' && !drawn ? 5.1 : R - .1;
      a = freeAngle(a, half + .02, busy); busy.push([a, half + .03]);
      const t = Math.max(0, Math.min(1, (520 - p.pos[1]) / 300));
      y = low ? H / 2 : Math.max(H / 2 + .1, Math.min(wh - H / 2 - .12, 1.45 + t * .75));
      if (openW) {
        const wd = M({ map: TX.planks('#8a5a2a', '#7a4a22', 4) });
        mesh(new T.BoxGeometry(W + .2, H + .2, .07), wd, g, 0, y, -.05);
        if (!low) [-1, 1].forEach(s => mesh(new T.CylinderGeometry(.05, .06, y, 8), M({ color: 0x5e3b1e }), g, s * W * .35, y / 2, -.13));
      }
    }
    g.position.set(Math.sin(a) * d, 0, -Math.cos(a) * d); g.rotation.y = -a;
    g.add(inner); inner.position.y = y;
    return { g, inner, y, a, W, H, m, openC };
  }

  function build(r) {
    dispose();
    scene = new T.Scene(); scene.background = new T.Color(0x0d0805);
    items = []; flames = []; anims = []; seed = 11;
    glowTex = glowTex || TX.glow();
    const w = r.w, spec = (r.bg ? drawnWorld(r.bg) : w.pic ? drawnWorld(picUrl(w), w.door) : (WORLD3[w.id] || (w.w3 ? specWorld : WORLD3.lishka))(w)) || {};
    // הדלת
    const da = azOf(r.door[0]), dg = add(new T.Group()); dg.position.set(Math.sin(da) * (R - .14), 0, -Math.cos(da) * (R - .14)); dg.rotation.y = -da;
    door = buildDoor(spec.door || 'wood', dg); door.az = da; door.x = dg.position.x; door.z = dg.position.z;
    const dh = mesh(new T.BoxGeometry(1.9, 2.9, .6), B({ visible: false }), dg, 0, 1.45, .2); dh.userData.door = true; door.hit = dh;
    // החפצים
    nP = r.puzzles.length;
    const busy = busyOf(w).slice(r.bg || w.pic ? 99 : 0).concat([[da, .3]]);
    r.puzzles.concat(r.decoys || []).forEach((p, i) => {
      const mt = Olamot.mountOf(p);
      if (mt) {
        const q = mounted(p, mt, r, busy), g = q.g, rad = Math.max(q.W, q.H) / 2 + .1;
        // הטבעת עומדת סביב החפץ, ולא על הרצפה
        const ring = mesh(new T.RingGeometry(rad, rad + .12, 40), B({ color: 0xffd35a, transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), g, 0, q.y, .12);
        // התווית: מעל חפץ קיר, ומתחת לחפץ תקרה (למעלה יש חבל)
        const tag = sprite(tagTex(String(i + 1)), .42, .42, g), top = mt === 'ceil' ? q.y - q.H / 2 - .65 : q.y + q.H / 2 - (mt === 'low' ? .2 : .1); tag.position.set(0, top + .35, .3);
        g.updateMatrixWorld(true);
        const hit = mesh(new T.BoxGeometry(q.W + .3, q.H + .3, .7), B({ visible: false }), g, 0, q.y, .1); hit.userData.i = i;
        items.push({ i, g, inner: q.inner, ring, tag, hit, az: q.a, x: g.position.x, z: g.position.z, y: q.y, up: true, sway: mt === 'ceil', scale: 1, top, shown: true, solved: false, pop: 1, real: i < nP });
        return;
      }
      const a = azOf(p.pos[0]), d = distOf(p.pos[1]);
      const g = add(new T.Group()); g.position.set(Math.sin(a) * d, 0, -Math.cos(a) * d); g.rotation.y = -a;
      const inner = add(new T.Group(), g);
      let base = 0;
      // חפץ חדש מהרשימה המורחבת (bricha-tosafot.js) בנוי מדגם, כמו חפץ שה-AI ציירה
      const own = p.kind === 'own' && Olamot.ownOk(p.oimg), model = own ? Olamot.modelOk(p.omodel) : !OBJ[p.kind] && Olamot.MODELS && Olamot.MODELS[p.kind] || null;
      const obj = add(new T.Group(), inner);
      // דגם נמוך עומד על בסיס, ודגם גבוה על הרצפה
      let h = model ? modelObj(obj, model) : 0;
      if (model ? h < .6 : own || SMALL.includes(p.kind)) base = pedestal(inner, spec.stoneBase);
      obj.position.y = base;
      if (!model) h = own ? ownObj(obj, p.oimg) : (OBJ[p.kind] || OBJ.teiva)(obj) || .6;
      inner.scale.setScalar(1.3);
      const top = (base + h) * 1.3;
      const ring = mesh(new T.RingGeometry(.62, .78, 40), B({ color: 0xffd35a, transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), g, 0, .03, 0); ring.rotation.x = -Math.PI / 2;
      const tag = sprite(tagTex(String(i + 1)), .42, .42, g); tag.position.y = top + .35;
      g.updateMatrixWorld(true); // בלי זה המשטח ללחיצה נבנה במרכז החדר ולא על החפץ
      const box = new T.Box3().setFromObject(inner).expandByScalar(.15), sz = new T.Vector3(), c = new T.Vector3(); box.getSize(sz); box.getCenter(c);
      const hit = mesh(new T.BoxGeometry(sz.x, sz.y + .3, sz.z), B({ visible: false }), null, c.x, c.y + .15, c.z); hit.userData.i = i;
      items.push({ i, g, inner, ring, tag, hit, scale: 1.3, az: a, x: g.position.x, z: g.position.z, top, shown: true, solved: false, pop: 1, real: i < nP });
    });
    // אבק באוויר
    const n = 260, pa = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const a = rnd() * 6.28, rr = 1.5 + rnd() * (R - 2); pa[k * 3] = Math.sin(a) * rr; pa[k * 3 + 1] = .3 + rnd() * 3.4; pa[k * 3 + 2] = -Math.cos(a) * rr; }
    const dgeo = new T.BufferGeometry(); dgeo.setAttribute('position', new T.BufferAttribute(pa, 3));
    add(new T.Points(dgeo, new T.PointsMaterial({ map: glowTex, color: 0xffd9a0, size: .05, transparent: true, opacity: .45, depthWrite: false, blending: T.AdditiveBlending })));
    // משטח שקוף על הרצפה: לוחצים עליו כדי ללכת לשם
    floorM = mesh(new T.CircleGeometry(R, 32), B({ visible: false }), null, 0, .02, 0); floorM.rotation.x = -Math.PI / 2; floorM.userData.floor = true;
    floorM.updateMatrixWorld(true);
    yaw = tYaw = 0; pitch = tPitch = -.08;
    px = pz = 0; goal = null; camera.position.set(0, EYE, 0);
  }

  function show(r, s) {
    if (!renderer) return;
    st = s || {};
    if (room !== r) { room = r; build(r); }
    const next = r.solved.indexOf(false);
    items.forEach(it => {
      const vis = !st.hidden(it.i), solved = !!r.solved[it.i];
      if (vis && !it.shown) { it.pop = 0; anims.push({ t: 0, it }); }
      it.shown = vis; it.g.visible = vis;
      // תווית: ✓ לחידה שנפתרה, מנעול לחפץ נעול, ומספר לשאר
      const tk = solved ? 'ok' : it.i === st.lock ? 'lock' : String(it.i + 1);
      if (tk !== it.tk) { it.tk = tk; it.tag.material.map = tagTex(tk); it.tag.material.needsUpdate = true; }
      if (solved !== it.solved) { it.solved = solved; it.ring.material.color.set(solved ? 0x6fd46f : 0xffd35a); }
    });
    setDoor(r.open, r.lockLabel || `${r.puzzles.length} ספרות`);
    st.next = next;
    help(hs);
    resize();
  }
  // עזרה: חץ זהב (רק אחרי זמן של חיפוש) והארה של החפץ הבא. במצב חיפוש אין מספרים ואין טבעות
  function help(h) {
    hs = Object.assign({ arrow: false, glow: -1, hunt: false }, h || {});
    items.forEach(it => {
      it.tag.visible = !hs.hunt || it.solved || it.i === (st && st.lock);
      it.ring.visible = hs.hunt ? it.i === hs.glow : true;
    });
  }

  /* ---------- שליטה ---------- */
  const ptrs = new Map(); let drag = null, pinch0 = 0, fov0 = 70;
  const ray = () => new T.Raycaster();
  function pick(cx, cy) {
    const rc = canvas.getBoundingClientRect(), nd = new T.Vector2((cx - rc.left) / rc.width * 2 - 1, -(cy - rc.top) / rc.height * 2 + 1);
    const rr = ray(); rr.setFromCamera(nd, camera);
    const list = items.filter(it => it.shown).map(it => it.hit).concat(door ? [door.hit] : [], floorM ? [floorM] : []);
    const h = rr.intersectObjects(list, false)[0];
    return h ? Object.assign({ p: h.point }, h.object.userData) : null;
  }
  /* ---------- הליכה ---------- */
  // לאן מסתכלים כדי לראות נקודה (x, z) מהמקום שעומדים בו
  const angTo = (x, z) => -Math.atan2(x - px, -(z - pz));
  // לא נכנסים לקיר ולא לתוך חפץ
  function free(x, z) {
    const d = Math.hypot(x, z);
    if (d > WALL) { x *= WALL / d; z *= WALL / d; }
    items.forEach(it => {
      if (!it.shown || it.up) return;   // חפץ שעל הקיר או על התקרה לא חוסם את הדרך
      const dx = x - it.x, dz = z - it.z, e = Math.hypot(dx, dz);
      if (e < BODY) { const k = e < 1e-4 ? 1 : BODY / e; x = it.x + (e < 1e-4 ? BODY : dx * k); z = it.z + (e < 1e-4 ? 0 : dz * k); }
    });
    return [x, z];
  }
  function walk(dt) {
    let moved = false;
    if (keys.l || keys.r) { tYaw += (keys.l - keys.r) * TURN * dt; goal = null; }
    const f = keys.f - keys.b;
    let dx = 0, dz = 0;
    if (f) { dx = -Math.sin(yaw) * f * SPEED * dt; dz = -Math.cos(yaw) * f * SPEED * dt; goal = null; }
    else if (goal) {
      const gx = goal[0] - px, gz = goal[1] - pz, d = Math.hypot(gx, gz);
      if (d < .08) goal = null;
      else { const k = Math.min(d, SPEED * dt * Math.min(1, d + .3)) / d; dx = gx * k; dz = gz * k; }
    }
    if (dx || dz) {
      const n = free(px + dx, pz + dz);
      if (goal && Math.hypot(n[0] - px, n[1] - pz) < Math.hypot(dx, dz) * .3) goal = null;   // נתקע בחפץ: עוצרים
      moved = n[0] !== px || n[1] !== pz; px = n[0]; pz = n[1];
    }
    camera.position.set(px, EYE + (moved ? Math.sin(clock * 9) * .015 : 0), pz);
  }
  function goTo(p) {
    // הולכים עד קצת לפני הנקודה, ומסתובבים אליה
    const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
    if (d < .3) return;
    const k = Math.max(0, d - .4) / d, t = free(px + dx * k, pz + dz * k);
    goal = t; tYaw = yaw + wrap(angTo(p.x, p.z) - yaw);
  }
  function home() { goal = [0, 0]; }
  function pad() {
    padEl = document.createElement('div'); padEl.id = 'walk3'; padEl.hidden = true;
    padEl.innerHTML = `<button type="button" data-k="f" aria-label="ללכת קדימה" title="קדימה">▲</button>
      <button type="button" data-k="l" aria-label="להסתובב שמאלה" title="להסתובב שמאלה">◀</button><button type="button" data-k="b" aria-label="ללכת אחורה" title="אחורה">▼</button><button type="button" data-k="r" aria-label="להסתובב ימינה" title="להסתובב ימינה">▶</button>
      <button type="button" data-k="h" aria-label="לחזור לאמצע החדר" title="לאמצע החדר">⌂</button>`;
    padEl.querySelectorAll('button').forEach(b => {
      const k = b.dataset.k;
      if (k === 'h') { b.onclick = home; return; }
      const on = e => { e.preventDefault(); keys[k] = 1; b.classList.add('on'); }, off = () => { keys[k] = 0; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, off));
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
    document.body.appendChild(padEl);
  }
  function bind() {
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
      else if (ptrs.size === 2) { const a = [...ptrs.values()]; pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); fov0 = tFov; if (drag) drag.moved = true; }
    });
    canvas.addEventListener('pointermove', e => {
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) { const a = [...ptrs.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch0 > 0) tFov = Math.max(35, Math.min(BASE + 8, fov0 * pinch0 / d)); return; }
      if (drag && ptrs.size === 1) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
        if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 8) drag.moved = true;
        const k = .0045 * (fov / 70); tYaw += dx * k; tPitch = Math.max(-1.1, Math.min(1, tPitch + dy * k));
        return;
      }
      if (e.pointerType === 'mouse') { const u = pick(e.clientX, e.clientY); canvas.style.cursor = u && (u.door || u.i != null) ? 'pointer' : u && u.floor ? 'crosshair' : 'grab'; }
    });
    const up = e => {
      ptrs.delete(e.pointerId);
      if (drag && !drag.moved && ptrs.size === 0) {
        const u = pick(e.clientX, e.clientY);
        if (u && u.door) H.onDoor && H.onDoor();
        else if (u && u.i != null) { lookItem(u.i); H.onObj && H.onObj(u.i); }
        else if (u && u.floor) goTo(u.p);
      }
      if (ptrs.size === 0) drag = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); tFov = Math.max(35, Math.min(BASE + 8, tFov + e.deltaY * .03)); }, { passive: false });
    // מקלדת: חצים או WASD. למעלה ולמטה הולכים, ימינה ושמאלה מסתובבים
    const KEY = { ArrowUp: 'f', w: 'f', W: 'f', 'ו': 'f', ArrowDown: 'b', s: 'b', S: 'b', 'ד': 'b', ArrowLeft: 'l', a: 'l', A: 'l', 'ש': 'l', ArrowRight: 'r', d: 'r', D: 'r', 'ג': 'r' };
    document.addEventListener('keydown', e => {
      if (!on || document.querySelector('.ov:not([hidden])') || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
      const k = KEY[e.key]; if (!k) return;
      e.preventDefault(); keys[k] = 1;
    });
    document.addEventListener('keyup', e => { const k = KEY[e.key]; if (k) keys[k] = 0; });
    addEventListener('blur', () => { keys = { f: 0, b: 0, l: 0, r: 0 }; });
    addEventListener('resize', resize);
    arrowEl = document.createElement('button');
    arrowEl.id = 'arrow3'; arrowEl.type = 'button'; arrowEl.setAttribute('aria-label', 'להסתובב אל החפץ הבא'); arrowEl.textContent = '➤'; arrowEl.hidden = true;
    arrowEl.onclick = () => { const t = target(); if (t != null) tYaw = yaw + wrap(t - yaw); };
    document.body.appendChild(arrowEl);
    pad();
  }
  function lookItem(i) { const it = items[i]; if (!it) return; tYaw = yaw + wrap(angTo(it.x, it.z) - yaw); tPitch = it.up ? Math.max(-.22, Math.min(.7, Math.atan2(it.y - EYE, Math.max(.8, Math.hypot(it.x - px, it.z - pz))) * .9)) : -.22; }
  // לאן כדאי להסתכל: החפץ הבא שלא נפתר, ואם כולם נפתרו - הדלת
  function target() {
    if (!room) return null;
    if (typeof hs.target === 'number') { const t = hs.target >= 0 ? items[hs.target] : null; if (t && t.shown) return angTo(t.x, t.z); if (hs.target < 0 && door) return angTo(door.x, door.z); }
    const it = items.find(x => x.real && x.shown && !x.solved);
    return it ? angTo(it.x, it.z) : door ? angTo(door.x, door.z) : null;
  }
  function resize() {
    if (!renderer) return;
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; BASE = camera.aspect < 1 ? 88 : 70;
    if (!drag && Math.abs(tFov - BASE) > 20) tFov = BASE;
    camera.updateProjectionMatrix();
  }

  /* ---------- לולאת ציור ---------- */
  function frame(now) {
    if (!on) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; clock += dt;
    const s = Math.min(1, dt * 8);
    const ov = !!document.querySelector('.ov:not([hidden])');
    if (ov) { keys = { f: 0, b: 0, l: 0, r: 0 }; goal = null; }
    walk(dt);
    yaw += (tYaw - yaw) * s; pitch += (tPitch - pitch) * s; fov += (tFov - fov) * Math.min(1, dt * 6);
    camera.rotation.set(pitch, yaw, 0);
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    flames.forEach(f => { const k = 1 + Math.sin(clock * 9 + f.ph) * .08 + Math.sin(clock * 23 + f.ph * 2) * .05; f.f.scale.set(1, k, 1); f.glowS.material.opacity = .75 + (k - 1) * 2; if (f.L) f.L.intensity = f.base * k; });
    items.forEach(it => { if (!it.solved) it.ring.material.opacity = .35 + Math.sin(clock * 3.5 + it.i) * .3; else it.ring.material.opacity = .25; it.tag.position.y = it.top + .35 + Math.sin(clock * 2 + it.i) * .04; if (it.sway) it.inner.rotation.z = Math.sin(clock * .9 + it.i) * .025; });
    anims = anims.filter(a => {
      a.t += dt; const k = Math.min(1, a.t / .9), e = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 7) : 1;
      a.it.inner.scale.setScalar(a.it.scale * Math.max(.01, e)); a.it.ring.scale.setScalar(1 + (1 - k) * 2);
      return k < 1;
    });
    doorStep(dt);
    // חץ זהב אל החפץ הבא כשהוא מחוץ למסך
    const t = target();
    if (t != null && arrowEl && hs.arrow && !document.querySelector('.ov:not([hidden])')) {
      const diff = wrap(t - yaw), half = Math.atan(Math.tan(fov * Math.PI / 360) * camera.aspect);
      const out = Math.abs(diff) > half * .85;
      arrowEl.hidden = !out;
      if (out) { arrowEl.className = diff > 0 ? 'left' : 'right'; }
    } else if (arrowEl) arrowEl.hidden = true;
    renderer.render(scene, camera);
  }

  /* ---------- ממשק ---------- */
  function init(cv, handlers) {
    T = window.THREE; H = handlers || {};
    if (renderer) return;
    canvas = cv;
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    camera = new T.PerspectiveCamera(70, 1, .05, 60); camera.position.set(0, 1.55, 0); camera.rotation.order = 'YXZ';
    bind(); resize();
  }
  function active(v) {
    on = !!v;
    if (arrowEl && !on) arrowEl.hidden = true;
    if (padEl) padEl.hidden = !on;
    if (!on) keys = { f: 0, b: 0, l: 0, r: 0 };
    if (on && !raf) { last = 0; resize(); raf = requestAnimationFrame(frame); }
  }
  function focus(i) { lookItem(i); }
  return { supported, load, init, active, show, help, focus, get ready() { return !!renderer; } };
})();
