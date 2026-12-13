const fs = require('fs');
const path = require('path');
const { run } = require('./run');
const { ffmpegPath } = require('./bin');

const MAX_FRAMES = 48;

// Claude가 볼 장면 사진을 일정 간격으로 뽑는다. 긴 변 640px JPEG.
async function extractFrames(src, duration, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const interval = Math.max(0.5, duration / MAX_FRAMES);
  await run(ffmpegPath, [
    '-y', '-i', src,
    '-vf', `fps=1/${interval},scale='if(gt(iw,ih),640,-2)':'if(gt(iw,ih),-2,640)'`,
    '-q:v', '5', path.join(outDir, 'f_%03d.jpg'),
  ]);
  const files = fs.readdirSync(outDir).filter((f) => f.startsWith('f_')).sort();
  return files.map((f, i) => ({
    file: path.join(outDir, f),
    t: Math.min(duration, +(i * interval).toFixed(2)),
  }));
}

module.exports = { extractFrames };
