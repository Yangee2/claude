const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { probe, probeAudio } = require('./core/probe');
const { extractFrames } = require('./core/frames');
const { makePlan } = require('./core/planner');
const { normalizeReel } = require('./core/normalize');
const { renderReel } = require('./core/render');
const { transcribe, MODELS } = require('./core/transcribe');
const { alignCaptions } = require('./core/align');
const { buildTranscriptSrt, ANIMS } = require('./core/subtitles');
const { SFX, sfxPath } = require('./core/sfx');
const { BACKGROUNDS, LAYOUTS, bgPath } = require('./core/backgrounds');

// ---- API 키: 운영체제 암호화(safeStorage)로 내 PC에만 저장 ----
const keyFile = () => path.join(app.getPath('userData'), 'api-key.bin');

function loadKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  try {
    const buf = fs.readFileSync(keyFile());
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : null;
  } catch {
    return null;
  }
}

ipcMain.handle('key:has', () => Boolean(loadKey()));
ipcMain.handle('key:set', (_e, key) => {
  key = String(key || '').trim();
  if (!key) {
    fs.rmSync(keyFile(), { force: true });
    return false;
  }
  if (!safeStorage.isEncryptionAvailable()) throw new Error('이 PC에서는 키를 안전하게 저장할 수 없습니다.');
  fs.writeFileSync(keyFile(), safeStorage.encryptString(key));
  return true;
});

// ---- 원본 고르기 ----
ipcMain.handle('video:pick', async () => {
  const r = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: '영상', extensions: ['mp4', 'mov', 'm4v', 'mkv', 'avi', 'webm'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const src = r.filePaths[0];
  return { src, url: pathToFileURL(src).href, name: path.basename(src), ...(await probe(src)) };
});

// ---- Claude 초벌 편집 계획 ----
ipcMain.handle('asr:models', () => Object.fromEntries(Object.entries(MODELS).map(([k, v]) => [k, v.label])));

async function runTranscribe(src, quality, send) {
  return transcribe(src, { quality, cacheDir: path.join(app.getPath('userData'), 'asr'), onProgress: send });
}

// 받아쓰기만 따로 (편집 계획 없이)
ipcMain.handle('asr:run', async (e, { src, quality }) => {
  const send = (msg) => e.sender.send('progress', msg);
  const t = await runTranscribe(src, quality, send);
  send(t.segments.length ? `받아쓰기 완료: ${t.segments.length}문장` : '말소리를 찾지 못했어요.');
  return t;
});

ipcMain.handle('plan:make', async (e, { src, note, asrQuality }) => {
  const send = (msg) => e.sender.send('progress', msg);
  const apiKey = loadKey();
  if (!apiKey) throw new Error('먼저 Claude API 키를 넣어주세요.');
  const info = await probe(src);

  let transcript = null;
  if (asrQuality && info.hasAudio) {
    try {
      transcript = await runTranscribe(src, asrQuality, send);
      send(transcript.segments.length ? `받아쓰기 완료: ${transcript.segments.length}문장` : '말소리가 없어 화면만 보고 편집해요.');
    } catch (err) {
      send(`받아쓰기 실패, 화면만 보고 계속해요: ${err.message}`);
    }
  }

  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'shorts-frames-'));
  try {
    send(`장면 사진 뽑는 중… (원본 ${info.duration.toFixed(1)}초)`);
    const frames = await extractFrames(src, info.duration, work);
    send(`Claude가 장면 ${frames.length}장${transcript && transcript.segments.length ? '과 받아쓰기를' : '을'} 보고 편집 계획을 짜는 중… (보통 30초~2분)`);
    const { plan, usage, model } = await makePlan({ apiKey, frames, duration: info.duration, note, transcript });
    send(`완료: 릴스 ${plan.reels.length}개 (토큰 입력 ${usage.input_tokens} / 출력 ${usage.output_tokens}, ${model})`);
    return { plan, duration: info.duration, transcript };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
});

ipcMain.handle('captions:align', (_e, { reel, segments }) => alignCaptions(reel, segments));

ipcMain.handle('asr:save-srt', async (_e, { src, segments }) => {
  const dir = path.join(path.dirname(src), '편집결과');
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, `${path.basename(src, path.extname(src))}_받아쓰기.srt`);
  fs.writeFileSync(out, buildTranscriptSrt(segments), 'utf8');
  shell.showItemInFolder(out);
  return out;
});

// ---- 배경음악 ----
ipcMain.handle('bgm:pick', async () => {
  const r = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: '음악', extensions: ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  const { duration } = await probeAudio(p);
  return { path: p, url: pathToFileURL(p).href, name: path.basename(p), duration };
});

ipcMain.handle('anim:list', () => ANIMS);

// ---- 효과음 ----
ipcMain.handle('sfx:list', () =>
  Object.entries(SFX).map(([key, label]) => ({ key, label, url: pathToFileURL(sfxPath(key)).href }))
);
ipcMain.handle('sfx:pick', async () => {
  const r = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: '효과음', extensions: ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  const { duration } = await probeAudio(p);
  if (duration > 10) throw new Error('효과음은 10초 이하 파일만 넣을 수 있어요. 긴 음악은 배경음악으로 넣어주세요.');
  return { path: p, url: pathToFileURL(p).href, name: path.basename(p, path.extname(p)) };
});

// ---- 배경 ----
ipcMain.handle('bg:list', () => ({
  backgrounds: BACKGROUNDS.map((b) => ({ ...b, url: pathToFileURL(bgPath(b.key)).href })),
  layouts: LAYOUTS,
}));
ipcMain.handle('bg:pick', async () => {
  const r = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: '이미지', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  return { key: p, label: path.basename(p, path.extname(p)), url: pathToFileURL(p).href };
});

// ---- 렌더 ----
function outPathFor(src, index, kind) {
  const dir = path.join(path.dirname(src), '편집결과');
  fs.mkdirSync(dir, { recursive: true });
  const base = path.basename(src, path.extname(src));
  return path.join(dir, `${base}_릴스${index + 1}_${kind}.mp4`);
}

ipcMain.handle('render', async (e, { src, reel, index, kind, keepAudio, bgm, audioInCapcut, background, layout }) => {
  const info = await probe(src);
  const clean = normalizeReel(reel, info.duration);
  if (!clean.clips.length) throw new Error('컷이 하나도 없습니다.');
  const burn = kind === 'preview';
  const out = outPathFor(src, index, burn ? '미리보기' : '캡컷용');
  e.sender.send('progress', burn ? '미리보기 영상 만드는 중…' : '캡컷용 영상과 자막(SRT) 만드는 중…');
  // 캡컷용은 기본으로 음악·효과음 없이 (캡컷에서 넣음). 켜면 같이 넣는다
  const withExtras = burn || Boolean(audioInCapcut);
  const music = bgm && bgm.path && withExtras ? bgm : null;
  if (music && !fs.existsSync(music.path)) throw new Error(`음악 파일을 찾을 수 없습니다: ${music.path}`);
  for (const fx of clean.sfx) if (!sfxPath(fx.sound)) e.sender.send('progress', `효과음 파일을 찾을 수 없어 뺐어요: ${fx.sound}`);
  // 배경은 화면 구성이라 캡컷용에도 똑같이 넣는다
  const bgLayout = background && LAYOUTS[layout] && layout !== 'fill' ? layout : 'fill';
  if (bgLayout !== 'fill' && !bgPath(background)) throw new Error(`배경 이미지를 찾을 수 없습니다: ${background}`);
  const bg = bgLayout === 'fill' ? null : background;
  await renderReel({ src, reel: clean, outPath: out, burnSubs: burn, keepAudio, bgm: music, sfx: withExtras, background: bg, layout: bgLayout });
  fs.writeFileSync(out.replace(/\.mp4$/, '.plan.json'), JSON.stringify({ ...clean, bgm: music, background: bg, layout: bgLayout }, null, 2), 'utf8');
  e.sender.send('progress', `저장됨: ${out}`);
  return { out, url: pathToFileURL(out).href + `?v=${Date.now()}`, total: clean.total };
});

ipcMain.handle('reveal', (_e, p) => shell.showItemInFolder(p));
ipcMain.handle('open-external', (_e, url) => {
  if (/^https:\/\/(console|platform)\.(anthropic|claude)\.com\//.test(url)) shell.openExternal(url);
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: Number(process.env.SHORTS_WIN_H) || 860,
    title: 'Claude 쇼츠 편집기',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  return win;
}

app.whenReady().then(() => {
  const win = createWindow();
  if (process.env.SHORTS_SCREENSHOT) {
    win.webContents.once('did-finish-load', async () => {
      await new Promise((r) => setTimeout(r, 800));
      if (process.env.SHORTS_DEMO) await win.webContents.executeJavaScript('window.__demo && window.__demo()');
      await new Promise((r) => setTimeout(r, 800));
      const img = await win.webContents.capturePage();
      fs.writeFileSync(process.env.SHORTS_SCREENSHOT, img.toPNG());
      app.quit();
    });
  }
});
app.on('window-all-closed', () => app.quit());
