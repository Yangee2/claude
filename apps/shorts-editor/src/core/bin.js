// ffmpeg/ffprobe 실행 파일 경로. 패키징된 앱에서는 asar 밖(app.asar.unpacked)에 있다.
const ffmpegStatic = require('ffmpeg-static');
const ffprobeStatic = require('ffprobe-static');
const path = require('path');

const unpack = (p) => p && p.replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`);

module.exports = {
  ffmpegPath: unpack(ffmpegStatic),
  ffprobePath: unpack(ffprobeStatic.path),
  fontsDir: unpack(path.join(__dirname, '..', '..', 'fonts')),
  soundsDir: unpack(path.join(__dirname, '..', '..', 'sounds')),
  backgroundsDir: unpack(path.join(__dirname, '..', '..', 'backgrounds')),
};
