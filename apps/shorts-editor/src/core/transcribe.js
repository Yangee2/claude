// 내레이션 받아쓰기: FFmpeg로 16kHz 모노 PCM을 뽑아 Whisper(transformers.js, 내 PC에서 실행)에 넣는다.
// 모델은 처음 한 번 huggingface.co 에서 내려받아 캐시하고, 그다음부터는 인터넷 없이 돈다.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { ffmpegPath } = require('./bin');

const MODELS = {
  fast: {
    id: 'onnx-community/whisper-base',
    dtype: { encoder_model: 'fp32', decoder_model_merged: 'q8' },
    label: '빠름 (약 140MB, 한국어 정확도 낮음)',
  },
  normal: {
    id: 'onnx-community/whisper-small',
    dtype: { encoder_model: 'fp32', decoder_model_merged: 'q8' },
    label: '보통 (약 500MB, 기본)',
  },
  accurate: {
    id: 'onnx-community/whisper-large-v3-turbo',
    dtype: { encoder_model: 'q4', decoder_model_merged: 'q4' },
    label: '정확 (약 760MB, 느림)',
  },
};
const SAMPLE_RATE = 16000;

// 원본 소리를 Float32Array(16kHz, mono)로
function decodeAudio(src) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, ['-v', 'error', '-i', src, '-vn', '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', 'pipe:1'], { windowsHide: true });
    const chunks = [];
    let err = '';
    p.stdout.on('data', (d) => chunks.push(d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => {
      if (code !== 0) return reject(new Error(`소리를 읽지 못했습니다:\n${err.slice(-800)}`));
      const buf = Buffer.concat(chunks);
      // Buffer는 오프셋이 4의 배수가 아닐 수 있어 복사해서 정렬한다
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      resolve(new Float32Array(ab, 0, Math.floor(buf.byteLength / 4)));
    });
  });
}

// 거의 무음이면 받아쓰기를 건너뛴다 (Whisper는 무음에서 엉뚱한 문장을 지어내기도 함)
function isMostlySilent(audio) {
  let peak = 0;
  let sum = 0;
  for (let i = 0; i < audio.length; i++) {
    const a = Math.abs(audio[i]);
    if (a > peak) peak = a;
    sum += a * a;
  }
  const rms = Math.sqrt(sum / Math.max(1, audio.length));
  return peak < 0.02 || rms < 0.003;
}

// 말소리 구간 찾기(VAD): 30ms 단위 소리 크기로 무음에서 끊는다.
// 구간마다 따로 받아쓰면 시작·끝 시각이 정확해지고, 30초 경계에서 문장이 중복되는 문제도 없다.
const FRAME = 0.03;
const MAX_REGION = 25;
function speechRegions(audio) {
  const step = Math.round(SAMPLE_RATE * FRAME);
  const n = Math.floor(audio.length / step);
  const rms = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    let sum = 0;
    for (let i = f * step; i < (f + 1) * step; i++) sum += audio[i] * audio[i];
    rms[f] = Math.sqrt(sum / step);
  }
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const floor = sorted[Math.floor(n * 0.1)] || 0;
  const loud = sorted[Math.floor(n * 0.95)] || 0;
  const thr = Math.max(0.006, floor * 3, loud * 0.08);

  // 말소리 프레임 → 구간 (0.35초 미만의 짧은 쉼은 이어 붙임)
  const raw = [];
  let cur = null;
  let quiet = 0;
  for (let f = 0; f < n; f++) {
    if (rms[f] >= thr) {
      if (!cur) cur = { a: f, b: f };
      cur.b = f;
      quiet = 0;
    } else if (cur && ++quiet * FRAME > 0.35) {
      raw.push(cur);
      cur = null;
    }
  }
  if (cur) raw.push(cur);

  const pad = Math.round(0.15 / FRAME);
  const regions = [];
  for (const r of raw) {
    if ((r.b - r.a + 1) * FRAME < 0.25) continue; // 딸깍 소리 같은 짧은 잡음
    let a = Math.max(0, r.a - pad);
    const b = Math.min(n - 1, r.b + pad);
    // 너무 긴 구간은 가장 조용한 지점에서 나눈다
    while ((b - a) * FRAME > MAX_REGION) {
      const lo = a + Math.round(MAX_REGION * 0.6 / FRAME);
      const hi = a + Math.round(MAX_REGION / FRAME);
      let cut = lo;
      for (let f = lo; f <= hi; f++) if (rms[f] < rms[cut]) cut = f;
      regions.push({ start: a * FRAME, end: cut * FRAME });
      a = cut;
    }
    regions.push({ start: a * FRAME, end: (b + 1) * FRAME });
  }
  return regions;
}

// Whisper가 무음·음악 구간에서 자주 지어내는 문장
const HALLUCINATIONS = [/시청해\s*주셔서\s*감사합니다/, /구독과\s*좋아요/, /^MBC\s*뉴스/, /^\s*[.…♪]+\s*$/];

const pipes = {};
async function getPipe(quality, cacheDir, onProgress) {
  const key = `${quality}|${cacheDir}`;
  if (!pipes[key]) {
    pipes[key] = (async () => {
      const { pipeline, env } = await import('@huggingface/transformers');
      if (cacheDir) env.cacheDir = cacheDir;
      const seen = new Set();
      return pipeline('automatic-speech-recognition', MODELS[quality].id, {
        dtype: MODELS[quality].dtype,
        progress_callback: (p) => {
          if (p.status === 'progress' && p.total > 5e6) {
            const pct = Math.floor(p.progress / 10) * 10;
            const k = `${p.file}|${pct}`;
            if (!seen.has(k)) { seen.add(k); onProgress?.(`받아쓰기 모델 준비 중 ${pct}% (처음엔 내려받느라 몇 분 걸려요) — ${p.file}`); }
          }
        },
      });
    })().catch((e) => { delete pipes[key]; throw e; });
  }
  return pipes[key];
}

async function transcribe(src, { quality = 'normal', cacheDir, onProgress } = {}) {
  if (!MODELS[quality]) quality = 'normal';

  // 같은 파일·같은 품질이면 지난 결과를 다시 쓴다
  let cacheFile = null;
  if (cacheDir) {
    const st = fs.statSync(src);
    const h = crypto.createHash('sha1').update(`${path.resolve(src)}|${st.size}|${st.mtimeMs}|${quality}`).digest('hex').slice(0, 16);
    cacheFile = path.join(cacheDir, 'transcripts', `${h}.json`);
    if (fs.existsSync(cacheFile)) return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  }

  onProgress?.('소리 읽는 중…');
  const audio = await decodeAudio(src);
  let result;
  if (!audio.length || isMostlySilent(audio)) {
    result = { segments: [], silent: true };
  } else {
    const asr = await getPipe(quality, cacheDir, onProgress);
        const dur = audio.length / SAMPLE_RATE;
    const regions = speechRegions(audio);
    const segments = [];
    for (const [i, r] of regions.entries()) {
      onProgress?.(`받아쓰는 중 ${i + 1}/${regions.length} (${r.start.toFixed(1)}~${r.end.toFixed(1)}초)`);
      const piece = audio.subarray(Math.floor(r.start * SAMPLE_RATE), Math.ceil(r.end * SAMPLE_RATE));
      const out = await asr(piece, { language: 'korean', task: 'transcribe', return_timestamps: true });
      const chunks = out.chunks && out.chunks.length ? out.chunks : [{ text: out.text, timestamp: [0, r.end - r.start] }];
      for (const c of chunks) {
        const text = String(c.text || '').trim();
        if (!text || HALLUCINATIONS.some((re) => re.test(text))) continue;
        const a = r.start + Number(c.timestamp?.[0] ?? 0);
        const b = c.timestamp?.[1] == null ? r.end : Math.min(r.end, r.start + Number(c.timestamp[1]));
        segments.push({ start: +a.toFixed(2), end: +Math.min(dur, Math.max(b, a + 0.3)).toFixed(2), text });
      }
    }
    result = { segments, silent: false };
  }
  result.model = MODELS[quality].id;

  if (cacheFile) {
    fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify(result), 'utf8');
  }
  return result;
}

module.exports = { transcribe, decodeAudio, speechRegions, MODELS };
