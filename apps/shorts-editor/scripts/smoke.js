// API 없이 렌더링 파이프라인만 확인한다: 테스트 영상 생성 → 가짜 편집 계획 → 미리보기/캡컷용 출력
const fs = require('fs');
const os = require('os');
const path = require('path');
const { run } = require('../src/core/run');
const { ffmpegPath } = require('../src/core/bin');
const { probe } = require('../src/core/probe');
const { extractFrames } = require('../src/core/frames');
const { normalizePlan } = require('../src/core/normalize');
const { renderReel } = require('../src/core/render');

(async () => {
  const dir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-'));
  fs.mkdirSync(dir, { recursive: true });
  const cases = [
    { name: 'landscape_audio', args: ['-f', 'lavfi', '-i', 'testsrc2=s=1920x1080:r=30:d=20', '-f', 'lavfi', '-i', 'sine=f=440:d=20'] },
    { name: 'portrait_silent', args: ['-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=20'] },
  ];
  for (const c of cases) {
    const src = path.join(dir, `${c.name}.mp4`);
    await run(ffmpegPath, ['-y', ...c.args, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-shortest', src]);
    const info = await probe(src);
    const frames = await extractFrames(src, info.duration, path.join(dir, `${c.name}_frames`));
    console.log(c.name, info, 'frames:', frames.length, 'last t:', frames.at(-1).t);

    const plan = normalizePlan({
      summary: 'test',
      reels: [{
        product_name: '테스트 립\n03 로지핑크',
        target_and_save_point: 'x',
        clips: [
          { start: 12, end: 13.5, role: 'hook', note: '' },
          { start: 2, end: 4.5, role: 'show', note: '' },
          { start: 6, end: 8.5, role: 'swatch', note: '' },
          { start: 12, end: 13.8, role: 'result', note: '' },
          { start: 12, end: 13, role: 'ending', note: '' },
          { start: 25, end: 30, role: 'ending', note: '범위 밖 → 잘려야 함' },
        ],
        captions: [
          { start: 0, end: 1.5, style: 'hook', text: '– 여쿨 필수 –\n이 색 하나면 끝?' },
          { start: 1.5, end: 4, style: 'body', text: '촉촉한데\n번짐 없는 핑크' },
          { start: 4, end: 7, style: 'body', text: '손목에 한 번만 발라도\n이 정도 발색' },
          { start: 7, end: 9.5, style: 'ending', text: '저장해두고\n립 살 때 꺼내보세요' },
        ],
        instagram_caption: '', hashtags: [], shooting_tips: [],
      }],
    }, info.duration);
    const reel = plan.reels[0];
    console.log(' clips', reel.clips.map((x) => `${x.start}-${x.end}`).join(' '), 'total', reel.total);
    await renderReel({ src, reel, outPath: path.join(dir, `${c.name}_draft.mp4`), burnSubs: true });
    await renderReel({ src, reel, outPath: path.join(dir, `${c.name}_capcut.mp4`), burnSubs: false });
    for (const f of ['draft', 'capcut']) {
      const o = await probe(path.join(dir, `${c.name}_${f}.mp4`));
      console.log(` ${f}:`, o.width + 'x' + o.height, o.duration.toFixed(2) + 's', 'audio', o.hasAudio);
    }
    // 배경 무늬 + 배치 (가로 원본은 폭 맞추기, 세로 원본은 액자)
    const layout = c.name.startsWith('landscape') ? 'fit' : 'frame';
    const bgOut = path.join(dir, `${c.name}_bg.mp4`);
    await renderReel({ src, reel, outPath: bgOut, burnSubs: true, background: c.name.startsWith('landscape') ? 'burgundy-heart' : 'cream-gingham', layout });
    const ob = await probe(bgOut);
    console.log(` bg(${layout}):`, ob.width + 'x' + ob.height, ob.duration.toFixed(2) + 's', 'audio', ob.hasAudio);
    await run(ffmpegPath, ['-y', '-ss', '3', '-i', bgOut, '-frames:v', '1', path.join(dir, `${c.name}_bg_t3.png`)]);
    await run(ffmpegPath, ['-y', '-ss', '5', '-i', path.join(dir, `${c.name}_draft.mp4`), '-frames:v', '1', path.join(dir, `${c.name}_t5.png`)]);
    await run(ffmpegPath, ['-y', '-ss', '0.7', '-i', path.join(dir, `${c.name}_draft.mp4`), '-frames:v', '1', path.join(dir, `${c.name}_t0.png`)]);
  }
  console.log('OK', dir);
})().catch((e) => { console.error(e); process.exit(1); });
