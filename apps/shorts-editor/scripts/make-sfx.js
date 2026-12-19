// 기본 효과음을 FFmpeg로 직접 합성해 sounds/ 에 만든다 (저작권 걱정 없음).
// 다시 만들기: node scripts/make-sfx.js
const fs = require('fs');
const path = require('path');
const { run } = require('../src/core/run');
const { ffmpegPath } = require('../src/core/bin');

const OUT = path.join(__dirname, '..', 'sounds');
const SR = 48000;

const SOUNDS = {
  // 뿅: 위로 올라가는 짧은 음
  pop: { d: 0.16, expr: 'sin(2*PI*(380*t+5200*t*t))*exp(-t*22)*0.9' },
  // 띠링: 종소리 두 번 (미-라)
  ding: {
    d: 1.0,
    expr:
      '(0.55*sin(2*PI*1318.5*t)+0.18*sin(2*PI*2637*t))*exp(-5*t)' +
      '+gte(t,0.11)*(0.55*sin(2*PI*1760*(t-0.11))+0.18*sin(2*PI*3520*(t-0.11)))*exp(-4.5*(t-0.11))',
  },
  // 딸깍: 아주 짧은 클릭
  click: { d: 0.06, expr: '(0.7*sin(2*PI*2400*t)+0.5*(random(0)*2-1))*exp(-t*160)' },
  // 반짝: 높은 음 네 개가 빠르게
  sparkle: {
    d: 0.9,
    expr: [0, 0.06, 0.12, 0.18]
      .map((o, i) => `gte(t,${o})*0.32*sin(2*PI*${[2093, 2637, 3136, 4186][i]}*(t-${o}))*exp(-9*(t-${o}))`)
      .join('+'),
  },
  // 띵: 부드러운 알림음 하나
  bell: { d: 0.9, expr: '(0.6*sin(2*PI*880*t)+0.25*sin(2*PI*1760*t)+0.1*sin(2*PI*2640*t))*exp(-5.5*t)' },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, s] of Object.entries(SOUNDS)) {
    const fadeOut = Math.max(0, s.d - 0.02);
    await run(ffmpegPath, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc='${s.expr}':s=${SR}:d=${s.d}`,
      '-af', `${name === 'click' ? '' : 'afade=t=in:d=0.003,'}afade=t=out:st=${fadeOut}:d=0.02,alimiter=limit=0.9,aformat=channel_layouts=stereo`, '-c:a', 'pcm_s16le', path.join(OUT, `${name}.wav`)]);
  }
  // 슉: 걸러낸 잡음이 커졌다 작아짐
  await run(ffmpegPath, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `anoisesrc=color=pink:amplitude=0.8:d=0.42:r=${SR}`,
    '-af', 'highpass=f=700,lowpass=f=5000,afade=t=in:d=0.18:curve=exp,afade=t=out:st=0.18:d=0.24,volume=4,alimiter=limit=0.9,aformat=channel_layouts=stereo',
    '-c:a', 'pcm_s16le', path.join(OUT, 'whoosh.wav')]);
  console.log(fs.readdirSync(OUT).map((f) => `${f} ${fs.statSync(path.join(OUT, f)).size}B`).join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
