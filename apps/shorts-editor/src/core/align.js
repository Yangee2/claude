// 받아쓰기(원본 기준 시각)를 완성 릴스 시각으로 옮겨 본문 자막을 만든다.
const r2 = (n) => Math.round(n * 100) / 100;
const LINE = 14; // 한 줄 최대 글자
const MAX_CHARS = LINE * 2;

// 긴 문장을 띄어쓰기 기준으로 두 줄(28자) 이하 조각으로 나눈다
function splitText(text) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const pieces = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > MAX_CHARS && cur) {
      pieces.push(cur);
      cur = w;
    } else cur = next;
    if (/[.?!~]$/.test(w) && cur.length >= 8) { pieces.push(cur); cur = ''; }
  }
  if (cur) pieces.push(cur);
  return pieces;
}

// 한 조각을 두 줄로 (가운데에 가장 가까운 띄어쓰기에서)
function twoLines(text) {
  if (text.length <= LINE) return text;
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? text : `${text.slice(0, best)}\n${text.slice(best + 1)}`;
}

// 문장 시간을 글자 수 비율로 나눠 조각마다 시각을 준다
function segmentPieces(seg) {
  const pieces = splitText(seg.text);
  const total = pieces.reduce((s, p) => s + p.length, 0) || 1;
  let t = seg.start;
  return pieces.map((text) => {
    const d = (seg.end - seg.start) * (text.length / total);
    const out = { start: t, end: t + d, text };
    t += d;
    return out;
  });
}

// 원본 시각 → 릴스 시각. 컷 여러 개에 걸치면 각각 만든다
function mapToReel(piece, clips) {
  const hits = [];
  let offset = 0;
  for (const c of clips) {
    const a = Math.max(piece.start, c.start);
    const b = Math.min(piece.end, c.end);
    if (b - a > 0.25) hits.push({ start: offset + (a - c.start), end: offset + (b - c.start) });
    offset += c.end - c.start;
  }
  return hits;
}

// hook·ending 자막은 그대로 두고, 그 사이를 말소리 자막으로 채운다
function alignCaptions(reel, segments) {
  const keep = reel.captions.filter((c) => c.style !== 'body');
  const hookEnd = Math.max(0, ...keep.filter((c) => c.style === 'hook').map((c) => c.end));
  const endStart = Math.min(Infinity, ...keep.filter((c) => c.style === 'ending').map((c) => c.start));

  const body = [];
  for (const seg of segments) {
    for (const p of segmentPieces(seg)) {
      for (const h of mapToReel(p, reel.clips)) {
        const start = Math.max(h.start, hookEnd);
        const end = Math.min(h.end, endStart);
        if (end - start >= 0.4) body.push({ start: r2(start), end: r2(end), style: 'body', text: twoLines(p.text) });
      }
    }
  }
  body.sort((a, b) => a.start - b.start);
  // 같은 문장이 루프 컷 등으로 연달아 나오면 하나로 합친다
  const merged = [];
  for (const b of body) {
    const last = merged.at(-1);
    if (last && last.text === b.text && b.start - last.end < 0.1) last.end = b.end;
    else merged.push(b);
  }
  return [...keep, ...merged].sort((a, b) => a.start - b.start);
}

module.exports = { alignCaptions, splitText, twoLines, mapToReel };
