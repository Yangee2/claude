const fs = require('fs');
const os = require('os');
const path = require('path');
const { run } = require('./run');
const { ffmpegPath, fontsDir } = require('./bin');
const { probe } = require('./probe');
const { buildAss, buildSrt } = require('./subtitles');

// 컷을 이어 붙여 1080×1920 세로 영상으로 만든다.
// burnSubs=true: 자막을 영상에 입힌 미리보기. false: 자막 없는 영상 + SRT (캡컷 마무리용)
async function renderReel({ src, reel, outPath, burnSubs = true, keepAudio = true }) {
  const info = await probe(src);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'shorts-'));
  try {
    const n = reel.clips.length;
    const useAudio = keepAudio && info.hasAudio;
    const parts = [];
    reel.clips.forEach((c, i) => {
      parts.push(
        `[0:v]trim=start=${c.start}:end=${c.end},setpts=PTS-STARTPTS,` +
          `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30[v${i}]`
      );
      if (useAudio) parts.push(`[0:a]atrim=start=${c.start}:end=${c.end},asetpts=PTS-STARTPTS,aresample=48000[a${i}]`);
    });
    const ins = reel.clips.map((_, i) => (useAudio ? `[v${i}][a${i}]` : `[v${i}]`)).join('');
    parts.push(`${ins}concat=n=${n}:v=1:a=${useAudio ? 1 : 0}${useAudio ? '[vc][ac]' : '[vc]'}`);

    if (burnSubs) {
      fs.writeFileSync(path.join(work, 'subs.ass'), buildAss(reel), 'utf8');
      for (const f of fs.readdirSync(fontsDir).filter((f) => /\.(ttf|otf)$/i.test(f))) {
        fs.copyFileSync(path.join(fontsDir, f), path.join(work, f));
      }
      // 윈도우 경로(C:\...)를 필터 안에 넣지 않으려고 작업 폴더를 cwd로 쓰고 상대 경로를 준다
      parts.push(`[vc]subtitles=subs.ass:fontsdir=.[vout]`);
    } else {
      parts.push(`[vc]null[vout]`);
    }

    const args = ['-y', '-i', path.resolve(src)];
    if (!useAudio) args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
    args.push('-filter_complex', parts.join(';'), '-map', '[vout]');
    args.push('-map', useAudio ? '[ac]' : '1:a', '-shortest');
    args.push(
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', path.resolve(outPath)
    );
    await run(ffmpegPath, args, { cwd: work });

    if (!burnSubs) fs.writeFileSync(outPath.replace(/\.mp4$/i, '.srt'), buildSrt(reel), 'utf8');
    return outPath;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

module.exports = { renderReel };
