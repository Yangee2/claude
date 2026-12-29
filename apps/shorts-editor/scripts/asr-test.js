// 받아쓰기 확인: node scripts/asr-test.js <영상> [fast|normal|accurate]
const path = require('path');
const os = require('os');
const { transcribe } = require('../src/core/transcribe');
(async () => {
  const t0 = Date.now();
  const r = await transcribe(process.argv[2], {
    quality: process.argv[3] || 'normal',
    cacheDir: path.join(os.tmpdir(), 'shorts-asr-cache'),
    onProgress: (m) => console.log('·', m),
  });
  console.log(JSON.stringify(r, null, 1));
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s`);
})().catch((e) => { console.error(e); process.exit(1); });
