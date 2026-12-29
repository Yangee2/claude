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

// ---- 자막 등장 효과 ----
// 기본은 'none' (brain/skills/shorts-edit 규칙 4: 자막 등장 애니메이션 없음). 사람이 고를 때만 켠다.
const ANIMS = {
  none: '없음',
  fade: '스르륵 (페이드)',
  pop: '톡 (커지며 등장)',
  slide: '올라오기',
  typing: '한 글자씩',
};

// 한 글자씩: 글자마다 투명 → 보이게. 색·크기 태그는 그대로 둔다
function typingText(segments, durMs) {
  const chars = segments.reduce((n, sg) => n + [...sg.text].filter((ch) => ch.trim()).length, 0) || 1;
  const step = Math.min(70, Math.max(25, Math.floor(Math.min(700, durMs * 0.45) / chars)));
  let k = 0;
  return segments
    .map((sg) => {
      let out = sg.tags ? `{${sg.tags}}` : '';
      for (const ch of sg.text) {
        if (ch === '\n') { out += '\\N'; continue; }
        if (!ch.trim()) { out += ch; continue; }
        const t = k++ * step;
        out += `{\\alpha&HFF&\\t(${t},${t + 1},\\alpha&H00&)}${ch.replace(/[{}]/g, '')}`;
      }
      return out;
    })
    .join('');
}

// segments: [{ tags, text }] (text의 줄바꿈은 \n), x·y: 자막 중심 위치
function animated(anim, segments, x, y, durMs) {
  const plain = () => segments.map((sg) => (sg.tags ? `{${sg.tags}}` : '') + assText(sg.text)).join('');
  switch (anim) {
    case 'fade':
      return `{\\an5\\pos(${x},${y})\\fad(180,80)\\blur3}${plain()}`;
    case 'pop':
      return `{\\an5\\pos(${x},${y})\\fad(60,0)\\fscx70\\fscy70\\t(0,130,\\fscx108\\fscy108)\\t(130,220,\\fscx100\\fscy100)\\blur3}${plain()}`;
    case 'slide':
      return `{\\an5\\move(${x},${y + 45},${x},${y},0,220)\\fad(150,0)\\blur3}${plain()}`;
    case 'typing':
      return `{\\an5\\pos(${x},${y})\\blur3}${typingText(segments, durMs)}`;
    default:
      return `{\\an5\\pos(${x},${y})\\blur3}${plain()}`;
  }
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

  // 자막마다 c.anim 이 있으면 그걸, 없으면 릴스 기본값(훅 / 본문·마무리)을 쓴다
  const defaults = { hook: 'none', body: 'none', ...(reel.caption_anim || {}) };
  for (const c of reel.captions) {
    const isHook = c.style === 'hook';
    const anim = ANIMS[c.anim] ? c.anim : (isHook ? defaults.hook : defaults.body);
    const durMs = Math.round((c.end - c.start) * 1000);
    let segments;
    if (isHook) {
      const parts = String(c.text).split(/\r?\n|\\n/);
      segments = parts.length > 1
        ? [{ tags: `\\fs70\\c${PINK}`, text: parts[0] + '\n' }, { tags: '\\fs120\\c&H00FFFFFF&', text: parts.slice(1).join(' ') }]
        : [{ tags: '', text: String(c.text) }];
    } else {
      segments = [{ tags: '', text: String(c.text).replace(/\\n/g, '\n') }];
    }
    const [style, y] = isHook ? ['Hook', 900] : ['Body', 520];
    lines.push(`Dialogue: 1,${assTime(c.start)},${assTime(c.end)},${style},,0,0,0,,${animated(anim, segments, 540, y, durMs)}`);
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

module.exports = { buildAss, buildSrt, buildTranscriptSrt, ANIMS };
