// AI kuondoa background (U²-Net-P, ~4.5MB, ONNX) kupitia onnxruntime-web. Inapakiwa tu mtumiaji anapochagua picha.
// Ikishindwa (hakuna mtandao/model), studio inarudi kwenye njia rahisi ya rangi bila kosa.
// Kupata ubora wa juu zaidi: weka silueta.onnx (~44MB) kwenye nida/models/ kisha badilisha MODEL_URL hapa chini.
const ORT_VER = '1.17.3';
const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VER + '/dist/';
const MODEL_URL = '/nida/models/u2netp.onnx';
const SIZE = 320; // U²-Net input size
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

let sessionP = null;
let failed = false;

const CACHE_NAME = 'karatapro-ai-v1'; // jina lilelile: waliokwisha pakua model hawapakui tena
const SIMD = (() => { try { return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11])); } catch (e) { return false; } })();
const WASM = SIMD ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm';
// Ukubwa wa takriban (bytes) wa kila faili, kwa ajili ya asilimia halisi ya upakuaji
const FILES = [
  { url: MODEL_URL, size: 4574861 },
  { url: ORT_BASE + 'ort.min.js', size: 542655, type: 'text/javascript' },
  { url: ORT_BASE + WASM, size: SIMD ? 10551547 : 9726745, type: 'application/wasm' },
];

// Ujumbe wa mara ya kwanza. Ndani ya app unaonyeshwa na ukurasa mkuu; /nida/ peke yake unaonyesha wake.
function notify(show, pct) {
  try {
    if (window.parent !== window && window.parent.oeNidaEngineProgress) return window.parent.oeNidaEngineProgress(show, pct);
  } catch (e) {}
  let el = document.getElementById('oe-engine-msg');
  if (!show) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'oe-engine-msg';
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:12px;border-radius:12px;background:#1d4ed8;color:#fff;font:600 13px sans-serif;text-align:center';
    document.body.appendChild(el);
  }
  el.textContent = 'Tunaandaa mfumo (mara ya kwanza tu). Subiri kidogo... ' + pct + '%';
}

async function download(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('download failed: ' + url);
  if (!r.body) return r.arrayBuffer();
  const reader = r.body.getReader(), parts = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); onBytes(value.length);
  }
  return new Blob(parts).arrayBuffer();
}

// Chukua faili zote kutoka hifadhi ya kifaa; pakua zile tu ambazo hazipo.
async function getFiles() {
  let cache = null;
  try { cache = await caches.open(CACHE_NAME); } catch (e) {}
  const hits = await Promise.all(FILES.map(async (f) => {
    try { const r = cache && await cache.match(f.url); return r ? await r.arrayBuffer() : null; } catch (e) { return null; }
  }));
  const missing = FILES.filter((f, i) => !hits[i]);
  if (!missing.length) return hits;
  // Omba browser isifute hifadhi hii ovyo (inaweza kukubali au kukataa)
  try { navigator.storage.persist().catch(() => {}); } catch (e) {}
  const total = missing.reduce((t, f) => t + f.size, 0);
  let got = 0;
  const onBytes = (n) => { got += n; notify(true, Math.min(99, Math.round(got / total * 100))); };
  notify(true, 0);
  try {
    return await Promise.all(FILES.map(async (f, i) => {
      if (hits[i]) return hits[i];
      const buf = await download(f.url, onBytes);
      try { if (cache) await cache.put(f.url, new Response(buf, { headers: { 'Content-Type': f.type || 'application/octet-stream' } })); } catch (e) {}
      return buf;
    }));
  } finally { notify(false, 100); }
}

function loadScript(buf) {
  return new Promise((resolve, reject) => {
    if (window.ort) return resolve();
    const url = URL.createObjectURL(new Blob([buf], { type: 'text/javascript' }));
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => { URL.revokeObjectURL(url); resolve(); };
    s.onerror = () => reject(new Error('ORT load failed'));
    document.head.appendChild(s);
  });
}

function getSession() {
  if (failed) return Promise.reject(new Error('AI matte unavailable'));
  if (!sessionP) {
    sessionP = (async () => {
      const [model, script, wasm] = await getFiles();
      await loadScript(script);
      const bytes = new Uint8Array(model);
      const ort = window.ort;
      const paths = {};
      ['ort-wasm.wasm', 'ort-wasm-simd.wasm', 'ort-wasm-threaded.wasm', 'ort-wasm-simd-threaded.wasm'].forEach((n) => { paths[n] = ORT_BASE + n; });
      paths[WASM] = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })); // injini kutoka hifadhi ya kifaa
      ort.env.wasm.wasmPaths = paths;
      ort.env.wasm.simd = true;
      ort.env.wasm.numThreads = (self.crossOriginIsolated && navigator.hardwareConcurrency) ? Math.min(4, navigator.hardwareConcurrency) : 1;
      const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
      let sess;
      try {
        ort.env.wasm.proxy = true; // inafanya kazi kwenye worker: simu haigandi wakati wa kuondoa background
        sess = await ort.InferenceSession.create(bytes, opts);
      } catch (e) {
        ort.env.wasm.proxy = false;
        sess = await ort.InferenceSession.create(bytes, opts);
      }
      return { ort, sess };
    })().catch((e) => { failed = true; sessionP = null; throw e; });
  }
  return sessionP;
}

// Anza kupakua model mapema (studio inapofunguka, au mtumiaji anapobonyeza "Pakia picha")
export function warm() { getSession().catch(() => {}); }

// cv: canvas yenye picha (w×h). Inarudisha Float32Array(w*h) ya alpha 0..1, au inatupa kosa.
export async function matte(cv) {
  const { ort, sess } = await getSession();
  const W = cv.width, H = cv.height;
  const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(cv, 0, 0, SIZE, SIZE);
  const d = cx.getImageData(0, 0, SIZE, SIZE).data;
  const n = SIZE * SIZE, f = new Float32Array(3 * n);
  let mx = 1; for (let i = 0; i < n; i++) mx = Math.max(mx, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  for (let i = 0; i < n; i++) {
    f[i] = (d[i * 4] / mx - MEAN[0]) / STD[0];
    f[n + i] = (d[i * 4 + 1] / mx - MEAN[1]) / STD[1];
    f[2 * n + i] = (d[i * 4 + 2] / mx - MEAN[2]) / STD[2];
  }
  const out = await sess.run({ [sess.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, SIZE, SIZE]) });
  const m = out[sess.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { if (m[i] < lo) lo = m[i]; if (m[i] > hi) hi = m[i]; }
  const rng = Math.max(1e-6, hi - lo);

  const mc = document.createElement('canvas'); mc.width = SIZE; mc.height = SIZE;
  const mxc = mc.getContext('2d');
  const img = mxc.createImageData(SIZE, SIZE);
  for (let i = 0; i < n; i++) {
    const v = Math.round(((m[i] - lo) / rng) * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
  }
  mxc.putImageData(img, 0, 0);
  const oc = document.createElement('canvas'); oc.width = W; oc.height = H;
  const ox = oc.getContext('2d', { willReadFrequently: true });
  ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = 'high';
  ox.drawImage(mc, 0, 0, W, H);
  const od = ox.getImageData(0, 0, W, H).data;
  const res = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    let v = od[i * 4] / 255;
    v = v < 0.08 ? 0 : v > 0.92 ? 1 : (v - 0.08) / 0.84; // kunoa kingo kidogo
    res[i] = v;
  }
  return res;
}
