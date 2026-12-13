// AI kuondoa background (U²-Net-P, ~4.5MB, ONNX) kupitia onnxruntime-web.
// Inatumika kwenye kifaa moja kwa moja; ikishindwa muda huo, studio hurudi kwenye njia ya rangi na bado inaweza kujaribu tena baadaye.
const ORT_VER = '1.17.3';
const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VER + '/dist/';
const MODEL_URL = '/nida/models/u2netp.onnx';
const SIZE = 320;
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

let sessionP = null;

const CACHE_NAME = 'karatapro-ai-v1';
const SIMD = (() => {
  try {
    return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
  } catch (e) {
    return false;
  }
})();
const WASM = SIMD ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm';
const FILES = [
  { url: MODEL_URL, size: 4574861 },
  { url: ORT_BASE + 'ort.min.js', size: 542655, type: 'text/javascript' },
  { url: ORT_BASE + WASM, size: SIMD ? 10551547 : 9726745, type: 'application/wasm' },
];

function notify(show, pct) {
  try {
    if (window.parent !== window && window.parent.oeNidaEngineProgress) {
      return window.parent.oeNidaEngineProgress(show, pct);
    }
  } catch (e) {}
  let el = document.getElementById('oe-engine-msg');
  if (!show) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'oe-engine-msg';
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:12px;border-radius:12px;background:#1d4ed8;color:#fff;font:600 13px sans-serif;text-align:center';
    document.body.appendChild(el);
  }
  el.textContent = 'Tunaandaa mfumo (mara ya kwanza tu). Subiri kidogo... ' + pct + '%';
}

async function download(url, onBytes) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 45000) : null;
  try {
    const r = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    if (!r.ok) throw new Error('download failed: ' + url);
    if (!r.body) return await r.arrayBuffer();
    const reader = r.body.getReader(), parts = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      onBytes(value.length);
    }
    return await new Blob(parts).arrayBuffer();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function getFiles() {
  let cache = null;
  try { cache = await caches.open(CACHE_NAME); } catch (e) {}
  const hits = await Promise.all(FILES.map(async (f) => {
    try {
      const r = cache && await cache.match(f.url);
      return r ? await r.arrayBuffer() : null;
    } catch (e) {
      return null;
    }
  }));
  const missing = FILES.filter((f, i) => !hits[i]);
  if (!missing.length) return hits;
  try { navigator.storage.persist().catch(() => {}); } catch (e) {}
  const total = missing.reduce((t, f) => t + f.size, 0);
  let got = 0;
  const onBytes = (n) => { got += n; notify(true, Math.min(99, Math.round((got / total) * 100))); };
  notify(true, 0);
  try {
    return await Promise.all(FILES.map(async (f, i) => {
      if (hits[i]) return hits[i];
      const buf = await download(f.url, onBytes);
      try {
        if (cache) await cache.put(f.url, new Response(buf, { headers: { 'Content-Type': f.type || 'application/octet-stream' } }));
      } catch (e) {}
      return buf;
    }));
  } finally {
    notify(false, 100);
  }
}

function loadScript(buf) {
  return new Promise((resolve, reject) => {
    if (window.ort) return resolve();
    const url = URL.createObjectURL(new Blob([buf], { type: 'text/javascript' }));
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => { URL.revokeObjectURL(url); resolve(); };
    s.onerror = () => { URL.revokeObjectURL(url); reject(new Error('ORT load failed')); };
    document.head.appendChild(s);
  });
}

async function createSess(ort, bytes, useProxy) {
  const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  ort.env.wasm.proxy = !!useProxy;
  return ort.InferenceSession.create(bytes, opts);
}

function getSession() {
  if (!sessionP) {
    sessionP = (async () => {
      const [model, script, wasm] = await getFiles();
      await loadScript(script);
      const bytes = new Uint8Array(model);
      const ort = window.ort;
      const paths = {};
      ['ort-wasm.wasm', 'ort-wasm-simd.wasm', 'ort-wasm-threaded.wasm', 'ort-wasm-simd-threaded.wasm'].forEach((n) => {
        paths[n] = ORT_BASE + n;
      });
      paths[WASM] = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
      ort.env.wasm.wasmPaths = paths;
      ort.env.wasm.simd = SIMD;
      ort.env.wasm.numThreads = 1;
      let sess;
      try {
        sess = await createSess(ort, bytes, true);
      } catch (e) {
        sess = await createSess(ort, bytes, false);
      }
      return { ort, sess, bytes };
    })().catch((e) => {
      sessionP = null;
      throw e;
    });
  }
  return sessionP;
}

export function warm() {
  getSession().catch(() => {});
}

// Ondoa vipande vidogo vya kelele vilivyojitenga na mtu halisi kwenye mask ya 320x320
function cleanMaskComponents(norm) {
  const n = SIZE * SIZE;
  const visited = new Uint8Array(n);
  const labels = new Int32Array(n);
  const queue = new Int32Array(n);
  const areas = [0];
  let curLabel = 0;

  for (let i = 0; i < n; i++) {
    if (visited[i] || norm[i] < 0.24) continue;
    curLabel++;
    let head = 0, tail = 0;
    queue[tail++] = i;
    visited[i] = 1;
    labels[i] = curLabel;
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % SIZE;
      const y = (idx - x) / SIZE;
      if (x > 0) { const nb = idx - 1; if (!visited[nb] && norm[nb] >= 0.22) { visited[nb] = 1; labels[nb] = curLabel; queue[tail++] = nb; } }
      if (x < SIZE - 1) { const nb = idx + 1; if (!visited[nb] && norm[nb] >= 0.22) { visited[nb] = 1; labels[nb] = curLabel; queue[tail++] = nb; } }
      if (y > 0) { const nb = idx - SIZE; if (!visited[nb] && norm[nb] >= 0.22) { visited[nb] = 1; labels[nb] = curLabel; queue[tail++] = nb; } }
      if (y < SIZE - 1) { const nb = idx + SIZE; if (!visited[nb] && norm[nb] >= 0.22) { visited[nb] = 1; labels[nb] = curLabel; queue[tail++] = nb; } }
    }
    areas.push(tail);
  }

  if (curLabel <= 1) return;
  let maxArea = 0;
  for (let l = 1; l <= curLabel; l++) {
    if (areas[l] > maxArea) maxArea = areas[l];
  }
  const minKeep = Math.max(48, maxArea * 0.08);
  for (let i = 0; i < n; i++) {
    const lbl = labels[i];
    if (lbl > 0 && areas[lbl] < minKeep) {
      norm[i] = 0;
    }
  }
}

export async function matte(cv, edge = 0) {
  let state = await getSession();
  const W = cv.width, H = cv.height;
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(cv, 0, 0, SIZE, SIZE);
  const d = cx.getImageData(0, 0, SIZE, SIZE).data;
  const n = SIZE * SIZE, f = new Float32Array(3 * n);
  let mx = 1;
  for (let i = 0; i < n; i++) mx = Math.max(mx, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  for (let i = 0; i < n; i++) {
    f[i] = (d[i * 4] / mx - MEAN[0]) / STD[0];
    f[n + i] = (d[i * 4 + 1] / mx - MEAN[1]) / STD[1];
    f[2 * n + i] = (d[i * 4 + 2] / mx - MEAN[2]) / STD[2];
  }

  let out;
  try {
    const tensor = new state.ort.Tensor('float32', f, [1, 3, SIZE, SIZE]);
    out = await state.sess.run({ [state.sess.inputNames[0]]: tensor });
  } catch (err) {
    // Ikiwa worker proxy imegoma wakati wa run(), jaribu moja kwa moja bila proxy
    state.sess = await createSess(state.ort, state.bytes, false);
    const tensor = new state.ort.Tensor('float32', f, [1, 3, SIZE, SIZE]);
    out = await state.sess.run({ [state.sess.inputNames[0]]: tensor });
  }

  const m = out[state.sess.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) {
    if (m[i] < lo) lo = m[i];
    if (m[i] > hi) hi = m[i];
  }

  const isProb = lo >= -0.05 && hi <= 1.05;
  const baseLo = isProb ? Math.min(lo, 0.08) : lo;
  const baseHi = isProb ? Math.max(hi, 0.55) : hi;
  const rng = Math.max(1e-5, baseHi - baseLo);

  const norm = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    norm[i] = Math.max(0, Math.min(1, (m[i] - baseLo) / rng));
  }
  cleanMaskComponents(norm);

  const mc = document.createElement('canvas');
  mc.width = SIZE;
  mc.height = SIZE;
  const mxc = mc.getContext('2d');
  const img = mxc.createImageData(SIZE, SIZE);
  for (let i = 0; i < n; i++) {
    const v = Math.round(norm[i] * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  mxc.putImageData(img, 0, 0);

  const oc = document.createElement('canvas');
  oc.width = W;
  oc.height = H;
  const ox = oc.getContext('2d', { willReadFrequently: true });
  ox.imageSmoothingEnabled = true;
  ox.imageSmoothingQuality = 'high';
  ox.drawImage(mc, 0, 0, W, H);
  const od = ox.getImageData(0, 0, W, H).data;

  // Kingo za picha: edge=-25 inabana/kusafisha halo zaidi, edge=+25 inapanua kingo
  const clampedEdge = Math.max(-25, Math.min(25, Number(edge) || 0));
  const shift = -clampedEdge * 0.0075;
  const loCut = Math.max(0.03, Math.min(0.45, 0.17 + shift));
  const hiCut = Math.max(loCut + 0.16, Math.min(0.98, 0.84 + shift * 0.55));
  const span = hiCut - loCut;

  const res = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    let v = od[i * 4] / 255;
    if (v <= loCut) v = 0;
    else if (v >= hiCut) v = 1;
    else {
      const t = (v - loCut) / span;
      v = t * t * (3 - 2 * t);
    }
    res[i] = v;
  }
  return res;
}
