const fs = require('fs');
const path = require('path');
const { soundsDir } = require('./bin');

// 기본 효과음 (scripts/make-sfx.js 로 합성). key는 Claude 계획과 화면에서 같이 쓴다
const SFX = {
  pop: '뿅',
  ding: '띠링',
  sparkle: '반짝',
  bell: '띵',
  whoosh: '슉',
  click: '딸깍',
};

// sound: 기본 효과음 key 또는 내 파일 절대 경로
function sfxPath(sound) {
  if (SFX[sound]) return path.join(soundsDir, `${sound}.wav`);
  if (sound && path.isAbsolute(sound) && fs.existsSync(sound)) return sound;
  return null;
}

module.exports = { SFX, sfxPath };
