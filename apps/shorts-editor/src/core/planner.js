const fs = require('fs');
const Anthropic = require('@anthropic-ai/sdk');
const { betaZodOutputFormat } = require('@anthropic-ai/sdk/helpers/beta/zod');
const { Plan } = require('./plan-schema');
const { SYSTEM_PROMPT } = require('./rules');
const { normalizePlan } = require('./normalize');

const MODEL = 'claude-opus-5-5';

// 장면 사진들을 Claude에게 보내 편집 계획을 받는다.
async function makePlan({ apiKey, frames, duration, note, transcript }) {
  const client = new Anthropic({ apiKey, timeout: 10 * 60 * 1000 });

  const content = [];
  for (const f of frames) {
    content.push({ type: 'text', text: `t=${f.t.toFixed(1)}s` });
    content.push({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data: fs.readFileSync(f.file).toString('base64') },
    });
  }
  content.push({
    type: 'text',
    text:
      `원본 길이: ${duration.toFixed(1)}초. 위 사진은 원본에서 뽑은 장면이다.\n` +
      transcriptText(transcript) +
      (note ? `만든 사람 메모: ${note}\n` : '') +
      '규칙대로 릴스 편집 계획을 만들어줘.',
  });

  let res;
  try {
    res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'high', format: betaZodOutputFormat(Plan) },
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error('API 키가 맞지 않습니다. 설정에서 키를 다시 넣어주세요.');
    if (e instanceof Anthropic.PermissionDeniedError) throw new Error('이 API 키로는 이 모델을 쓸 권한이 없습니다.');
    if (e instanceof Anthropic.RateLimitError) throw new Error('요청이 너무 많습니다. 1분쯤 뒤에 다시 시도해주세요.');
    if (e instanceof Anthropic.APIConnectionError) throw new Error('Claude 서버에 연결하지 못했습니다. 인터넷 연결을 확인해주세요.');
    if (e instanceof Anthropic.APIError) throw new Error(`Claude API 오류 ${e.status}: ${e.message}`);
    throw e;
  }

  if (res.stop_reason === 'refusal') throw new Error('Claude가 이 영상의 편집 계획을 거절했습니다.');
  if (res.stop_reason === 'max_tokens') throw new Error('응답이 너무 길어 잘렸습니다. 원본을 짧게 잘라 다시 시도해주세요.');
  if (!res.parsed_output) throw new Error('Claude 응답을 편집 계획으로 읽지 못했습니다.');

  return {
    plan: normalizePlan(res.parsed_output, duration),
    usage: res.usage,
    model: res.model,
  };
}

function transcriptText(transcript) {
  if (!transcript) return '';
  if (!transcript.segments.length) return '원본 음성: 내레이션 없음(무음 또는 말소리 없음).\n';
  const lines = transcript.segments.map((s) => `[${s.start.toFixed(1)}~${s.end.toFixed(1)}s] ${s.text}`);
  return `원본 음성 받아쓰기 (원본 기준 초, 자동 받아쓰기라 틀린 글자가 있을 수 있음):\n${lines.join('\n')}\n`;
}

module.exports = { makePlan, MODEL };
