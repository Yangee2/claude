const { run } = require('./run');
const { ffprobePath } = require('./bin');

// 영상 길이, 해상도, 오디오 유무
async function probe(src) {
  const { out } = await run(ffprobePath, [
    '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', src,
  ]);
  const info = JSON.parse(out);
  const v = info.streams.find((s) => s.codec_type === 'video');
  if (!v) throw new Error('영상 트랙이 없는 파일입니다.');
  const duration = parseFloat(info.format.duration || v.duration);
  if (!duration) throw new Error('영상 길이를 읽지 못했습니다.');
  return {
    duration,
    width: v.width,
    height: v.height,
    hasAudio: info.streams.some((s) => s.codec_type === 'audio'),
  };
}

module.exports = { probe };

// 음악 파일 길이 (영상 트랙이 없어도 됨)
async function probeAudio(src) {
  const { out } = await run(ffprobePath, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', src]);
  const info = JSON.parse(out);
  if (!info.streams.some((s) => s.codec_type === 'audio')) throw new Error('소리 트랙이 없는 파일입니다.');
  const duration = parseFloat(info.format.duration);
  if (!duration) throw new Error('음악 길이를 읽지 못했습니다.');
  return { duration };
}

module.exports.probeAudio = probeAudio;
