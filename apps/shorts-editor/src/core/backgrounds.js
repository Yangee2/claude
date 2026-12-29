// 릴스 배경 무늬. backgrounds/ 는 1080×1920 세로 배경 (scripts/make_backgrounds.py 가 backgrounds-src/ 원본을 확대 없이 이어 붙여 만든다).
const fs = require('fs');
const path = require('path');
const { backgroundsDir } = require('./bin');

const COLORS = { blue: '하늘색', burgundy: '버건디', cream: '크림', brown: '브라운' };
const PATTERNS = { flower: '꽃', dot: '도트', star: '별', stripe: '줄무늬', gingham: '깅엄', heart: '하트' };

// 파일 이름 = <색>-<무늬>.png
const BACKGROUNDS = [];
for (const c of Object.keys(COLORS)) {
  for (const p of Object.keys(PATTERNS)) {
    const key = `${c}-${p}`;
    if (fs.existsSync(path.join(backgroundsDir, `${key}.png`))) BACKGROUNDS.push({ key, label: `${COLORS[c]} ${PATTERNS[p]}` });
  }
}

// 영상 배치: fill = 화면 꽉 채우기(배경 안 보임), fit = 가로 폭에 맞추고 위아래 배경, frame = 작게 줄여 사방에 배경
const LAYOUTS = { fill: '꽉 채우기 (배경 안 보임)', fit: '폭에 맞추기 (위아래 배경)', frame: '액자 (사방 배경)' };

// 기본 key 또는 내 이미지 파일의 절대 경로
function bgPath(bg) {
  if (!bg) return null;
  if (BACKGROUNDS.some((b) => b.key === bg)) return path.join(backgroundsDir, `${bg}.png`);
  if (path.isAbsolute(bg) && fs.existsSync(bg)) return bg;
  return null;
}

module.exports = { BACKGROUNDS, LAYOUTS, bgPath };
