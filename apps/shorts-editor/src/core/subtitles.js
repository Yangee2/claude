// 스타일 B(차분한 리뷰형) 자막. 1080×1920 기준 위치는 brain/skills/shorts-edit/SKILL.md 5번.
const FONT = 'Gaegu';
const PINK = '&H00CFC3F5'; // #F5C3CF (ASS는 BBGGRR)

const pad = (n, w = 2) => String(n).padStart(w, '0');

function assTime(t) {
  const cs = Math.round(t * 100);
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  return `${h}:${pad(m)}:${pad(s)}.${pad(cs % 100)}`;
}

function srtTime(t) {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms % 1000, 3)}`;
}

const assText = (t) => String(t).replace(/[{}]/g, '').replace(/\r?\n|\\n/g, '\\N');

function buildAss(reel) {
  const head = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Body,${FONT},86,&H00FFFFFF,&H00FFFFFF,&H70000000,&H90000000,1,0,0,0,100,100,0,0,1,3,3,5,60,60,0,1
Style: Hook,${FONT},120,&H00FFFFFF,&H00FFFFFF,&H70000000,&H90000000,1,0,0,0,100,100,0,0,1,4,4,5,60,60,0,1
Style: Product,${FONT},60,&H00FFFFFF,&H00FFFFFF,&H70000000,&H90000000,1,0,0,0,100,100,0,0,1,3,2,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const lines = [];
  const soft = '{\\blur3}';

  // 상단 제품명: 훅이 끝난 뒤부터 마지막 자막 전까지 고정
  if (reel.product_name) {
    const hookEnd = Math.max(0, ...reel.captions.filter((c) => c.style === 'hook').map((c) => c.end));
    const endCap = reel.captions.find((c) => c.style === 'ending');
    const end = endCap ? endCap.start : reel.total;
    if (end - hookEnd > 0.3) {
      lines.push(`Dialogue: 0,${assTime(hookEnd)},${assTime(end)},Product,,0,0,0,,{\\an5\\pos(540,230)}${soft}${assText(reel.product_name)}`);
    }
  }

  for (const c of reel.captions) {
    if (c.style === 'hook') {
      const parts = String(c.text).split(/\r?\n|\\n/);
      const text = parts.length > 1
        ? `{\\fs70\\c${PINK}}${assText(parts[0])}\\N{\\fs120\\c&H00FFFFFF&}${assText(parts.slice(1).join(' '))}`
        : assText(c.text);
      lines.push(`Dialogue: 1,${assTime(c.start)},${assTime(c.end)},Hook,,0,0,0,,{\\an5\\pos(540,900)}${soft}${text}`);
    } else {
      lines.push(`Dialogue: 1,${assTime(c.start)},${assTime(c.end)},Body,,0,0,0,,{\\an5\\pos(540,520)}${soft}${assText(c.text)}`);
    }
  }
  return head + lines.join('\n') + '\n';
}

// 캡컷에서 '자막 가져오기'로 불러올 SRT (제품명은 캡컷에서 텍스트로 따로)
function buildSrt(reel) {
  return reel.captions
    .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${String(c.text).replace(/\\n/g, '\n')}\n`)
    .join('\n');
}

// 원본 전체 받아쓰기 SRT (원본 기준 시각)
function buildTranscriptSrt(segments) {
  return segments.map((s, i) => `${i + 1}\n${srtTime(s.start)} --> ${srtTime(s.end)}\n${s.text}\n`).join('\n');
}

module.exports = { buildAss, buildSrt, buildTranscriptSrt };
