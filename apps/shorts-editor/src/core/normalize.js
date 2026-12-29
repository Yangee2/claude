const MIN_CLIP = 0.4;
const r2 = (n) => Math.round(n * 100) / 100;

// Claude가 준 숫자를 원본 길이 안으로 맞추고, 자막을 완성 영상 길이 안으로 자른다.
function normalizeReel(reel, duration) {
  const clips = (reel.clips || [])
    .filter((c) => Number(c.start) < duration - MIN_CLIP) // 원본 밖을 가리키는 컷은 버린다
    .map((c) => {
      const start = r2(Math.min(Math.max(0, Number(c.start) || 0), duration - MIN_CLIP));
      const end = r2(Math.min(duration, Math.max(Number(c.end) || 0, start + MIN_CLIP)));
      return { ...c, start, end };
    })
    .filter((c) => c.end - c.start >= MIN_CLIP - 1e-6);

  const total = r2(clips.reduce((s, c) => s + (c.end - c.start), 0));

  const captions = (reel.captions || [])
    .map((c) => ({ ...c, text: String(c.text || '').trim(), start: r2(Math.max(0, Number(c.start) || 0)), end: r2(Math.min(total, Number(c.end) || 0)) }))
    .filter((c) => c.text && c.end - c.start > 0.1)
    .sort((a, b) => a.start - b.start);
  // 겹치면 앞 자막을 다음 자막 시작에서 끊는다
  for (let i = 0; i < captions.length - 1; i++) {
    if (captions[i].end > captions[i + 1].start) captions[i].end = captions[i + 1].start;
  }

  const SOUNDS = ['pop', 'ding', 'sparkle', 'bell', 'whoosh', 'click'];
  const sfx = (reel.sfx || [])
    .map((e) => ({ at: r2(Math.max(0, Number(e.at) || 0)), sound: e.sound, volume: e.volume ?? 0.6, reason: e.reason || '' }))
    .filter((e) => e.at < total - 0.05 && (SOUNDS.includes(e.sound) || /^([a-zA-Z]:[\\/]|\/)/.test(String(e.sound))))
    .sort((a, b) => a.at - b.at);

  return {
    product_name: reel.product_name || '',
    sfx,
    caption_anim: { hook: 'none', body: 'none', ...(reel.caption_anim || {}) },
    target_and_save_point: reel.target_and_save_point || '',
    instagram_caption: reel.instagram_caption || '',
    hashtags: reel.hashtags || [],
    shooting_tips: reel.shooting_tips || [],
    clips,
    captions: captions.filter((c) => c.end - c.start > 0.1),
    total,
  };
}

function normalizePlan(plan, duration) {
  return {
    summary: plan.summary || '',
    reels: (plan.reels || []).map((r) => normalizeReel(r, duration)).filter((r) => r.clips.length),
  };
}

module.exports = { normalizePlan, normalizeReel };
