const { z } = require('zod');

const Clip = z.object({
  start: z.number().describe('원본 영상 기준 시작 초'),
  end: z.number().describe('원본 영상 기준 끝 초'),
  role: z.enum(['hook', 'show', 'swatch', 'result', 'ending']),
  note: z.string().describe('이 컷에 무엇이 보이는지 한 줄'),
});

const Caption = z.object({
  start: z.number().describe('완성 릴스 기준 시작 초'),
  end: z.number().describe('완성 릴스 기준 끝 초'),
  style: z.enum(['hook', 'body', 'ending']),
  text: z.string().describe('줄바꿈은 \\n, 최대 두 줄'),
});

const Sfx = z.object({
  at: z.number().describe('완성 릴스 기준 초'),
  sound: z.enum(['pop', 'ding', 'sparkle', 'bell', 'whoosh', 'click']),
  reason: z.string().describe('왜 여기에 넣는지 한 줄'),
});

const Reel = z.object({
  product_name: z.string().describe('상단 고정 제품명. 모르면 빈 문자열'),
  target_and_save_point: z.string().describe('저격 타겟 & 저장 포인트 한 줄'),
  clips: z.array(Clip),
  captions: z.array(Caption),
  sfx: z.array(Sfx).describe('효과음 0~2개'),
  instagram_caption: z.string().describe('복사용 캡션, 핵심 3줄 이내 + 행동 유도 1줄'),
  hashtags: z.array(z.string()),
  shooting_tips: z.array(z.string()).describe('다음 촬영 때 고치면 좋을 점'),
});

const Plan = z.object({
  summary: z.string().describe('원본에 무엇이 찍혀 있는지 한두 문장'),
  reels: z.array(Reel),
});

module.exports = { Plan };
