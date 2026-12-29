const fs = require('fs');
const os = require('os');
const path = require('path');
const { run } = require('./run');
const { ffmpegPath, fontsDir } = require('./bin');
const { probe } = require('./probe');
const { buildAss, buildSrt } = require('./subtitles');
const { sfxPath } = require('./sfx');
const { bgPath } = require('./backgrounds');

// 컷을 이어 붙여 1080×1920 세로 영상으로 만든다.
// burnSubs=true: 자막을 영상에 입힌 미리보기. false: 자막 없는 영상 + SRT (캡컷 마무리용)
// bgm: { path, start(곡 안에서 시작할 초), volume(0~1), duck(말할 때 음악 줄이기) } 또는 null
// background: 기본 배경 key 또는 이미지 경로, layout: fill | fit | frame (fill이면 배경이 가려진다)
// sfx: true면 reel.sfx [{ at(릴스 기준 초), sound(기본 key 또는 파일 경로), volume(0~1) }] 를 섞는다
async function renderReel({ src, reel, outPath, burnSubs = true, keepAudio = true, bgm = null, sfx = true, background = null, layout = 'fill' }) {
  const info = await probe(src);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'shorts-'));
  try {
    const n = reel.clips.length;
    const useAudio = keepAudio && info.hasAudio;
    const parts = [];
    const bgFile = layout !== 'fill' ? bgPath(background) : null;
    // 배경이 없으면 꽉 채우기. fit = 가로 1080에 맞춤, frame = 테두리 여백이 보이게 줄임
    const fitBox = !bgFile ? null : layout === 'frame' ? '920:1600' : '1080:1920';
    const scale = fitBox
      ? `scale=${fitBox}:force_original_aspect_ratio=decrease:force_divisible_by=2`
      : `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920`;
    reel.clips.forEach((c, i) => {
      parts.push(`[0:v]trim=start=${c.start}:end=${c.end},setpts=PTS-STARTPTS,${scale},setsar=1,fps=30[v${i}]`);
      if (useAudio) parts.push(`[0:a]atrim=start=${c.start}:end=${c.end},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo[a${i}]`);
    });
    const ins = reel.clips.map((_, i) => (useAudio ? `[v${i}][a${i}]` : `[v${i}]`)).join('');
    parts.push(`${ins}concat=n=${n}:v=1:a=${useAudio ? 1 : 0}${useAudio ? (bgFile ? '[vm][ac]' : '[vc][ac]') : bgFile ? '[vm]' : '[vc]'}`);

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

    const total = reel.clips.reduce((sum, c) => sum + (c.end - c.start), 0);
    const args = ['-y', '-i', path.resolve(src)];
    let nextInput = 1;

    // 배경: 가로 무늬 이미지를 세로 화면 높이에 맞춰 가운데를 잘라 깔고, 그 위에 영상을 가운데 얹는다
    if (bgFile) {
      args.push('-loop', '1', '-framerate', '30', '-t', total.toFixed(3), '-i', path.resolve(bgFile));
      const idx = nextInput++;
      parts.push(`[${idx}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,format=yuv420p[bgv]`);
      parts.push(`[bgv][vm]overlay=x=(W-w)/2:y=(H-h)/2:shortest=1:eof_action=endall[vc]`);
    }

    // 배경음악: 곡이 짧으면 반복, 앞 0.3초 페이드인, 끝 0.6초 페이드아웃(루프가 튀지 않게)
    if (bgm && bgm.path) {
      const vol = Math.min(1, Math.max(0, Number(bgm.volume ?? 0.25)));
      args.push('-stream_loop', '-1', '-ss', String(Math.max(0, Number(bgm.start) || 0)), '-i', path.resolve(bgm.path));
      const idx = nextInput++;
      const fadeOut = Math.max(0, total - 0.6).toFixed(2);
      parts.push(
        `[${idx}:a]atrim=0:${total.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,` +
          `volume=${vol.toFixed(3)},afade=t=in:d=0.3,afade=t=out:st=${fadeOut}:d=0.6[bg]`
      );
      if (useAudio && bgm.duck !== false) {
        // 말소리가 나올 때 음악을 자동으로 약 10dB 줄인다 (사이드체인 압축)
        parts.push(`[ac]asplit=2[voice][key]`);
        parts.push(`[bg][key]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=400[bgd]`);
        parts.push(`[voice][bgd]amix=inputs=2:duration=first:normalize=0[amain]`);
      } else if (useAudio) {
        parts.push(`[ac][bg]amix=inputs=2:duration=first:normalize=0[amain]`);
      } else {
        parts.push(`[bg]anull[amain]`);
      }
    } else if (useAudio) {
      parts.push(`[ac]anull[amain]`);
    } else {
      args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
      parts.push(`[${nextInput++}:a]atrim=0:${total.toFixed(3)}[amain]`);
    }

    // 효과음: 지정한 시각에 겹쳐 넣는다 (음악처럼 말소리에 눌리지 않음)
    const effects = (sfx ? reel.sfx || [] : [])
      .map((e) => ({ ...e, file: sfxPath(e.sound), at: Number(e.at) || 0 }))
      .filter((e) => e.file && e.at >= 0 && e.at < total - 0.05);
    if (effects.length) {
      const labels = effects.map((e, i) => {
        args.push('-i', path.resolve(e.file));
        const idx = nextInput++;
        const ms = Math.round(e.at * 1000);
        const vol = Math.min(1.5, Math.max(0, Number(e.volume ?? 0.6)));
        parts.push(
          `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${(total - e.at).toFixed(3)},` +
            `volume=${vol.toFixed(3)},adelay=${ms}|${ms}[fx${i}]`
        );
        return `[fx${i}]`;
      });
      parts.push(`[amain]${labels.join('')}amix=inputs=${labels.length + 1}:duration=first:normalize=0,alimiter=limit=0.95:level=0[aout]`);
    } else {
      parts.push(`[amain]anull[aout]`);
    }

    args.push('-filter_complex', parts.join(';'), '-map', '[vout]', '-map', '[aout]');
    args.push('-t', total.toFixed(3));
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
