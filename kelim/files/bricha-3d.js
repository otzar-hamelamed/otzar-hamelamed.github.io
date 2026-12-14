// חדרי בריחה בתלת־מימד: אותו חדר ואותן חידות של bricha.html, מצוירים עם three.js.
// מסתובבים בגרירה (עכבר או אצבע), מתקרבים בגלגלת או בצביטה, לוחצים על חפץ או על הדלת.
// הכל מצויר בקוד, בלי תמונות ובלי דמויות של אנשים.
window.Bricha3D = (function () {
  'use strict';
  const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const R = 6;                       // רדיוס החדר במטרים
  let T = null, renderer = null, scene = null, camera = null, canvas = null, H = {};
  let room = null, on = false, raf = 0, last = 0, clock = 0;
  let yaw = 0, pitch = -.1, fov = 70, tYaw = 0, tPitch = -.1, tFov = 70, BASE = 70;
  let items = [], door = null, flames = [], anims = [], arrowEl = null, st = {}, hs = { arrow: false, glow: -1, hunt: false }, nP = 0;

  /* ---------- טעינה ---------- */
  function supported() {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; }
  }
  let loading = null;
  function load() {
    if (window.THREE) return Promise.resolve();
    return loading || (loading = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = SRC; s.onload = () => (window.THREE ? ok() : no(new Error('three')));
      s.onerror = () => { loading = null; no(new Error('three')); };
      document.head.appendChild(s);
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
  function pedestal(g, stone) {
    if (stone) { mesh(new T.CylinderGeometry(.34, .4, .74, 18), M({ map: TX.stone('#8a7861', '#76664f', 3) }), g, 0, .37, 0); return .74; }
    const wood = M({ map: TX.planks('#7a4a22', '#6b4423', 2) });
    mesh(new T.BoxGeometry(.9, .06, .62), wood, g, 0, .72, 0);
    [[-.4, -.26], [.4, -.26], [-.4, .26], [.4, .26]].forEach(([x, z]) => mesh(new T.BoxGeometry(.06, .7, .06), wood, g, x, .35, z));
    return .75;
  }

  // חפץ משלי: התמונה שהמלמד העלה, עומדת על הבסיס
  function ownObj(g, src) {
    const S = .62, pl = mesh(new T.PlaneGeometry(S, S), B({ transparent: true, alphaTest: .05, side: T.DoubleSide, toneMapped: false }), g, 0, S / 2 + .02, 0);
    const im = new Image();
    im.onload = () => {
      const t = new T.Texture(im); t.needsUpdate = true; t.anisotropy = 4;
      pl.material.map = t; pl.material.needsUpdate = true;
      const a = im.width / im.height;
      if (a >= 1) { pl.scale.set(1, 1 / a, 1); pl.position.y = S / a / 2 + .02; } else pl.scale.set(a, 1, 1);
    };
    im.src = src;
    return S + .02;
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
  function build(r) {
    dispose();
    scene = new T.Scene(); scene.background = new T.Color(0x0d0805);
    items = []; flames = []; anims = []; seed = 11;
    glowTex = glowTex || TX.glow();
    const w = r.w, spec = (WORLD3[w.id] || WORLD3.lishka)(w) || {};
    // הדלת
    const da = azOf(r.door[0]), dg = add(new T.Group()); dg.position.set(Math.sin(da) * (R - .14), 0, -Math.cos(da) * (R - .14)); dg.rotation.y = -da;
    door = buildDoor(spec.door || 'wood', dg); door.az = da;
    const dh = mesh(new T.BoxGeometry(1.9, 2.9, .6), B({ visible: false }), dg, 0, 1.45, .2); dh.userData.door = true; door.hit = dh;
    // החפצים
    nP = r.puzzles.length;
    r.puzzles.concat(r.decoys || []).forEach((p, i) => {
      const a = azOf(p.pos[0]), d = distOf(p.pos[1]);
      const g = add(new T.Group()); g.position.set(Math.sin(a) * d, 0, -Math.cos(a) * d); g.rotation.y = -a;
      const inner = add(new T.Group(), g);
      let base = 0;
      const own = p.kind === 'own' && Olamot.ownOk(p.oimg);
      if (own || SMALL.includes(p.kind)) base = pedestal(inner, spec.stoneBase);
      const obj = add(new T.Group(), inner); obj.position.y = base;
      const h = own ? ownObj(obj, p.oimg) : (OBJ[p.kind] || OBJ.teiva)(obj) || .6;
      inner.scale.setScalar(1.3);
      const top = (base + h) * 1.3;
      const ring = mesh(new T.RingGeometry(.62, .78, 40), B({ color: 0xffd35a, transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), g, 0, .03, 0); ring.rotation.x = -Math.PI / 2;
      const tag = sprite(tagTex(String(i + 1)), .42, .42, g); tag.position.y = top + .35;
      g.updateMatrixWorld(true); // בלי זה המשטח ללחיצה נבנה במרכז החדר ולא על החפץ
      const box = new T.Box3().setFromObject(inner).expandByScalar(.15), sz = new T.Vector3(), c = new T.Vector3(); box.getSize(sz); box.getCenter(c);
      const hit = mesh(new T.BoxGeometry(sz.x, sz.y + .3, sz.z), B({ visible: false }), null, c.x, c.y + .15, c.z); hit.userData.i = i;
      items.push({ i, g, inner, ring, tag, hit, az: a, top, shown: true, solved: false, pop: 1, real: i < nP });
    });
    // אבק באוויר
    const n = 260, pa = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const a = rnd() * 6.28, rr = 1.5 + rnd() * (R - 2); pa[k * 3] = Math.sin(a) * rr; pa[k * 3 + 1] = .3 + rnd() * 3.4; pa[k * 3 + 2] = -Math.cos(a) * rr; }
    const dgeo = new T.BufferGeometry(); dgeo.setAttribute('position', new T.BufferAttribute(pa, 3));
    add(new T.Points(dgeo, new T.PointsMaterial({ map: glowTex, color: 0xffd9a0, size: .05, transparent: true, opacity: .45, depthWrite: false, blending: T.AdditiveBlending })));
    yaw = tYaw = 0; pitch = tPitch = -.08;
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
    const list = items.filter(it => it.shown).map(it => it.hit).concat(door ? [door.hit] : []);
    const h = rr.intersectObjects(list, false)[0];
    return h ? h.object.userData : null;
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
      if (e.pointerType === 'mouse') { const u = pick(e.clientX, e.clientY); canvas.style.cursor = u && (u.door || u.i != null) ? 'pointer' : 'grab'; }
    });
    const up = e => {
      ptrs.delete(e.pointerId);
      if (drag && !drag.moved && ptrs.size === 0) {
        const u = pick(e.clientX, e.clientY);
        if (u && u.door) H.onDoor && H.onDoor();
        else if (u && u.i != null) { lookItem(u.i); H.onObj && H.onObj(u.i); }
      }
      if (ptrs.size === 0) drag = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); tFov = Math.max(35, Math.min(BASE + 8, tFov + e.deltaY * .03)); }, { passive: false });
    document.addEventListener('keydown', e => {
      if (!on || document.querySelector('.ov:not([hidden])')) return;
      if (e.key === 'ArrowLeft') tYaw += .35; else if (e.key === 'ArrowRight') tYaw -= .35;
      else if (e.key === 'ArrowUp') tPitch = Math.min(1, tPitch + .2); else if (e.key === 'ArrowDown') tPitch = Math.max(-1.1, tPitch - .2);
    });
    addEventListener('resize', resize);
    arrowEl = document.createElement('button');
    arrowEl.id = 'arrow3'; arrowEl.type = 'button'; arrowEl.setAttribute('aria-label', 'להסתובב אל החפץ הבא'); arrowEl.textContent = '➤'; arrowEl.hidden = true;
    arrowEl.onclick = () => { const t = target(); if (t != null) tYaw = yaw + wrap(t - yaw); };
    document.body.appendChild(arrowEl);
  }
  function lookItem(i) { const it = items[i]; if (!it) return; tYaw = yaw + wrap(-it.az - yaw); tPitch = -.22; }
  // לאן כדאי להסתכל: החפץ הבא שלא נפתר, ואם כולם נפתרו - הדלת
  function target() {
    if (!room) return null;
    if (typeof hs.target === 'number') { const t = hs.target >= 0 ? items[hs.target] : null; if (t && t.shown) return -t.az; if (hs.target < 0 && door) return -door.az; }
    const it = items.find(x => x.real && x.shown && !x.solved);
    return it ? -it.az : door ? -door.az : null;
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
    yaw += (tYaw - yaw) * s; pitch += (tPitch - pitch) * s; fov += (tFov - fov) * Math.min(1, dt * 6);
    camera.rotation.set(pitch, yaw, 0);
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    flames.forEach(f => { const k = 1 + Math.sin(clock * 9 + f.ph) * .08 + Math.sin(clock * 23 + f.ph * 2) * .05; f.f.scale.set(1, k, 1); f.glowS.material.opacity = .75 + (k - 1) * 2; if (f.L) f.L.intensity = f.base * k; });
    items.forEach(it => { if (!it.solved) it.ring.material.opacity = .35 + Math.sin(clock * 3.5 + it.i) * .3; else it.ring.material.opacity = .25; it.tag.position.y = it.top + .35 + Math.sin(clock * 2 + it.i) * .04; });
    anims = anims.filter(a => {
      a.t += dt; const k = Math.min(1, a.t / .9), e = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 7) : 1;
      a.it.inner.scale.setScalar(1.3 * Math.max(.01, e)); a.it.ring.scale.setScalar(1 + (1 - k) * 2);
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
    if (on && !raf) { last = 0; resize(); raf = requestAnimationFrame(frame); }
  }
  function focus(i) { lookItem(i); }
  return { supported, load, init, active, show, help, focus, get ready() { return !!renderer; } };
})();
