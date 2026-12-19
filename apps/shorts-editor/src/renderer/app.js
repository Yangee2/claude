const $ = (id) => document.getElementById(id);
const state = {
  src: null, plan: null, current: 0, keepAudio: false, transcript: null,
  // 배경음악은 모든 릴스에 같이 쓴다. volume 0~1, start = 곡 안에서 시작할 초
  bgm: null,
  audioInCapcut: false, // 캡컷용에도 음악·효과음 넣기
  sfxLib: [], // 기본 효과음 [{key,label,url}]
  customSfx: [], // 내 효과음 파일 [{path,name,url}]
  // 배경 무늬도 모든 릴스에 같이 쓴다. bg = {key,label,url} 또는 null(꽉 채우기)
  bg: null, layout: 'fit', bgLib: [], customBg: [], layouts: {},
};
const bgmAudio = new Audio();
const sfxAudio = new Audio();
window.api.sfxList().then((l) => (state.sfxLib = l));
window.api.bgList().then((r) => { state.bgLib = r.backgrounds; state.layouts = r.layouts; });
state.anims = { none: '없음' };
window.api.animList().then((a) => (state.anims = a));

const ROLES = { hook: '훅', show: '보여주기', swatch: '발색', result: '결과', ending: '마무리' };
const STYLES = { hook: '훅(크게)', body: '본문', ending: '마무리' };
const r2 = (n) => Math.round(n * 100) / 100;

function log(msg, isErr = false) {
  const line = document.createElement('div');
  line.textContent = msg;
  if (isErr) line.className = 'err';
  $('log').appendChild(line);
  $('log').scrollTop = $('log').scrollHeight;
}
const errMsg = (e) => String(e && e.message ? e.message : e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) n.append(c);
  return n;
}

// ---------- API 키 ----------
async function refreshKey() {
  const has = await window.api.hasKey();
  $('keyBtn').textContent = has ? 'API 키 ✓' : 'API 키 설정';
  if (!has) $('keyPanel').classList.remove('hidden');
  return has;
}
$('keyBtn').onclick = () => $('keyPanel').classList.toggle('hidden');
$('consoleLink').onclick = (e) => { e.preventDefault(); window.api.openExternal('https://platform.claude.com/settings/keys'); };
$('keySave').onclick = async () => {
  try {
    await window.api.setKey($('keyInput').value);
    $('keyInput').value = '';
    $('keyPanel').classList.add('hidden');
    log('API 키를 저장했어요.');
  } catch (e) { log(errMsg(e), true); }
  refreshKey();
};
$('keyClear').onclick = async () => { await window.api.setKey(''); log('API 키를 지웠어요.'); refreshKey(); };

// ---------- 원본 ----------
$('pickBtn').onclick = async () => {
  try {
    const v = await window.api.pickVideo();
    if (!v) return;
    state.src = v;
    $('srcName').textContent = `${v.name} · ${v.duration.toFixed(1)}초 · ${v.width}×${v.height}${v.hasAudio ? '' : ' · 소리 없음'}`;
    $('srcVideo').src = v.url;
    $('srcVideo').classList.remove('hidden');
    $('planBtn').disabled = false;
    $('asrOn').checked = v.hasAudio;
    $('asrOn').disabled = !v.hasAudio;
    $('asrOnlyBtn').disabled = !v.hasAudio;
    setTranscript(null);
  } catch (e) { log(errMsg(e), true); }
};

// ---------- 받아쓰기 ----------
window.api.asrModels().then((models) => {
  $('asrQuality').replaceChildren(...Object.entries(models).map(([k, label]) => el('option', { value: k, textContent: label, selected: k === 'normal' })));
});

function fmt(t) {
  const m = Math.floor(t / 60);
  return `${m}:${(t - m * 60).toFixed(1).padStart(4, '0')}`;
}

function setTranscript(t) {
  state.transcript = t;
  const segs = t ? t.segments : [];
  $('transcriptBox').classList.toggle('hidden', !t);
  $('transcript').replaceChildren(
    ...(segs.length
      ? segs.map((s) => el('div', { className: 'seg', title: '눌러서 원본에서 듣기', on: { click: () => seekSource(s.start) } },
          el('span', { className: 't', textContent: fmt(s.start) }), el('span', { textContent: s.text })))
      : [el('div', { className: 'muted', textContent: '말소리를 찾지 못했어요.' })])
  );
  $('srtBtn').disabled = !segs.length;
  if (segs.length) state.keepAudio = true; // 내레이션이 있으면 원본 소리를 살린다
}

$('asrOnlyBtn').onclick = async () => {
  $('asrOnlyBtn').disabled = true;
  try {
    setTranscript(await window.api.transcribe({ src: state.src.src, quality: $('asrQuality').value }));
    if (state.plan) renderReel();
  } catch (e) { log(errMsg(e), true); }
  $('asrOnlyBtn').disabled = false;
};

$('srtBtn').onclick = async () => {
  try {
    const out = await window.api.saveTranscriptSrt({ src: state.src.src, segments: state.transcript.segments });
    log(`저장됨: ${out}`);
  } catch (e) { log(errMsg(e), true); }
};

$('planBtn').onclick = async () => {
  if (!(await refreshKey())) return log('먼저 API 키를 넣어주세요.', true);
  $('planBtn').disabled = true;
  try {
    const asrQuality = $('asrOn').checked && !$('asrOn').disabled ? $('asrQuality').value : null;
    const { plan, transcript } = await window.api.makePlan({ src: state.src.src, note: $('note').value.trim(), asrQuality });
    if (transcript) setTranscript(transcript);
    if (!plan.reels.length) throw new Error('쓸 만한 장면을 찾지 못했어요. 메모에 제품과 원하는 장면을 적고 다시 시도해보세요.');
    state.plan = plan;
    state.current = 0;
    renderAll();
  } catch (e) { log(errMsg(e), true); }
  $('planBtn').disabled = false;
};

window.api.onProgress((m) => log(m));

// ---------- 편집 화면 ----------
function seekSource(t) {
  const v = $('srcVideo');
  v.currentTime = t;
  v.play();
}

function renderAll() {
  const plan = state.plan;
  $('summary').classList.remove('hidden');
  $('summary').replaceChildren(el('h2', { textContent: 'Claude가 본 원본' }), el('div', { textContent: plan.summary }));
  $('tabs').replaceChildren(
    ...plan.reels.map((r, i) =>
      el('button', { className: i === state.current ? 'on' : '', textContent: `릴스 ${i + 1}${r.product_name ? ' · ' + r.product_name.split('\n')[0] : ''}`, on: { click: () => { state.current = i; renderAll(); } } })
    )
  );
  renderReel();
}

function reelTotal(reel) {
  return r2(reel.clips.reduce((s, c) => s + Math.max(0, c.end - c.start), 0));
}

function numInput(obj, key, onChange) {
  return el('input', { type: 'number', step: '0.1', min: '0', value: obj[key], on: { change: (e) => { obj[key] = r2(parseFloat(e.target.value) || 0); onChange(); } } });
}

function renderReel() {
  const reel = state.plan.reels[state.current];
  const idx = state.current;
  const total = reelTotal(reel);
  const rerender = () => renderReel();
  const hasSpeech = Boolean(state.transcript && state.transcript.segments.length);
  const plainReel = () => JSON.parse(JSON.stringify(reel, (k, v) => (k.startsWith('_') ? undefined : v)));

  const clipRows = reel.clips.map((c, i) =>
    el('tr', {},
      el('td', {}, el('select', { on: { change: (e) => (c.role = e.target.value) } },
        Object.entries(ROLES).map(([v, t]) => el('option', { value: v, textContent: t, selected: c.role === v })))),
      el('td', {}, numInput(c, 'start', rerender)),
      el('td', {}, numInput(c, 'end', rerender)),
      el('td', { className: 'len', textContent: `${r2(c.end - c.start)}초` }),
      el('td', {}, el('input', { value: c.note || '', on: { change: (e) => (c.note = e.target.value) } })),
      el('td', {},
        el('button', { className: 'small', textContent: '▶', title: '원본에서 보기', on: { click: () => seekSource(c.start) } }),
        el('button', { className: 'small', textContent: '🔔', title: '이 컷이 시작할 때 효과음 넣기', on: { click: () => {
          const at = r2(reel.clips.slice(0, i).reduce((s2, x) => s2 + (x.end - x.start), 0));
          (reel.sfx = reel.sfx || []).push({ at, sound: 'ding', volume: 0.6, reason: '' });
          reel.sfx.sort((a, b) => a.at - b.at);
          rerender();
        } } }),
        el('button', { className: 'small', textContent: '↑', disabled: i === 0, on: { click: () => { reel.clips.splice(i - 1, 0, reel.clips.splice(i, 1)[0]); rerender(); } } }),
        el('button', { className: 'small', textContent: '✕', on: { click: () => { reel.clips.splice(i, 1); rerender(); } } })
      )
    )
  );

  const capRows = reel.captions.map((c, i) =>
    el('tr', {},
      el('td', {}, numInput(c, 'start', () => {})),
      el('td', {}, numInput(c, 'end', () => {})),
      el('td', {}, el('select', { on: { change: (e) => (c.style = e.target.value) } },
        Object.entries(STYLES).map(([v, t]) => el('option', { value: v, textContent: t, selected: c.style === v })))),
      el('td', {}, el('select', { className: 'anim-sel', title: '이 자막만 다른 등장 효과', on: { change: (e) => { if (e.target.value) c.anim = e.target.value; else delete c.anim; } } },
        el('option', { value: '', textContent: '기본', selected: !c.anim }),
        Object.entries(state.anims).map(([v, t]) => el('option', { value: v, textContent: t.split(' (')[0], selected: c.anim === v })))),
      el('td', { style: 'width:50%' }, el('textarea', { value: c.text.replace(/\\n/g, '\n'), on: { change: (e) => (c.text = e.target.value) } })),
      el('td', {}, el('button', { className: 'small', textContent: '✕', on: { click: () => { reel.captions.splice(i, 1); rerender(); } } }))
    )
  );

  const previewVideo = el('video', { controls: true, loop: true, className: reel._preview ? '' : 'hidden', src: reel._preview ? reel._preview.url : '' });
  const doRender = async (kind, btn) => {
    btn.disabled = true;
    try {
      const bgm = state.bgm ? { path: state.bgm.path, start: state.bgm.start, volume: state.bgm.volume, duck: state.bgm.duck } : null;
      const res = await window.api.render({ src: state.src.src, reel: plainReel(), index: idx, kind, keepAudio: state.keepAudio, bgm, audioInCapcut: state.audioInCapcut,
        background: state.bg ? state.bg.key : null, layout: state.bg ? state.layout : 'fill' });
      if (kind === 'preview') { reel._preview = res; renderReel(); }
      else { reel._export = res; window.api.reveal(res.out); }
    } catch (e) { log(errMsg(e), true); }
    btn.disabled = false;
  };
  const previewBtn = el('button', { className: 'primary', textContent: '미리보기 만들기' });
  previewBtn.onclick = () => doRender('preview', previewBtn);
  const exportBtn = el('button', { textContent: '캡컷용 내보내기 (자막 없는 영상 + SRT)' });
  exportBtn.onclick = () => doRender('capcut', exportBtn);

  const lenWarn = total < 7 || total > 11 ? el('span', { className: 'warn', textContent: ` · 9초 안팎이 기본이에요` }) : null;

  $('editor').replaceChildren(
    el('div', { className: 'card reel' },
      el('div', {},
        el('div', { className: 'row' }, el('span', { className: 'pill', textContent: `완성 길이 ${total}초` }), lenWarn),
        el('p', { textContent: `🎯 ${reel.target_and_save_point}` }),
        el('h3', { textContent: '상단 제품명 (고정 자막)' }),
        el('textarea', { rows: 2, value: reel.product_name, on: { change: (e) => (reel.product_name = e.target.value) } }),

        el('h3', { textContent: '컷 순서 (원본 기준 초)' }),
        el('table', {}, el('thead', {}, el('tr', {}, ['역할', '시작', '끝', '길이', '메모', ''].map((t) => el('th', { textContent: t })))), el('tbody', {}, clipRows)),
        el('button', { className: 'small', textContent: '+ 지금 원본 위치에서 컷 추가', on: { click: () => {
          const t = r2($('srcVideo').currentTime || 0);
          reel.clips.push({ start: t, end: r2(t + 2), role: 'show', note: '' });
          rerender();
        } } }),

        el('h3', { textContent: '자막 (완성 릴스 기준 초)' }),
        animDefaults(reel),
        el('table', {}, el('thead', {}, el('tr', {}, ['시작', '끝', '종류', '효과', '내용 (최대 두 줄)', ''].map((t) => el('th', { textContent: t })))), el('tbody', {}, capRows)),
        el('button', { className: 'small', textContent: '+ 자막 추가', on: { click: () => {
          const last = reel.captions.at(-1);
          const s = last ? last.end : 0;
          reel.captions.push({ start: s, end: r2(s + 2), style: 'body', text: '' });
          rerender();
        } } }),

        hasSpeech ? el('button', { className: 'small', textContent: '🎙 본문 자막을 말소리에 맞추기', title: '훅·마무리 자막은 두고, 본문 자막을 받아쓰기 그대로 컷 위치에 맞춰 다시 만들어요', on: { click: async () => {
          try {
            reel.captions = await window.api.alignCaptions({ reel: plainReel(), segments: state.transcript.segments });
            log('본문 자막을 말소리 위치에 맞췄어요.');
            rerender();
          } catch (e) { log(errMsg(e), true); }
        } } }) : null,

        el('h3', { textContent: '인스타 캡션' }),
        el('div', { className: 'copybox', textContent: `${reel.instagram_caption}\n\n${reel.hashtags.join(' ')}` }),
        el('button', { className: 'small', textContent: '복사', on: { click: () => navigator.clipboard.writeText(`${reel.instagram_caption}\n\n${reel.hashtags.join(' ')}`).then(() => log('캡션을 복사했어요.')) } }),
        reel.shooting_tips.length ? el('h3', { textContent: '다음 촬영 팁' }) : null,
        reel.shooting_tips.length ? el('ul', { className: 'tips' }, reel.shooting_tips.map((t) => el('li', { textContent: t }))) : null
      ),
      el('div', { className: 'preview' },
        el('div', { className: 'row' }, previewBtn),
        el('label', { className: 'row muted' },
          el('input', { type: 'checkbox', checked: state.keepAudio, style: 'width:auto', on: { change: (e) => (state.keepAudio = e.target.checked) } }),
          hasSpeech ? '원본 소리 유지 (내레이션 있음)' : '원본 소리 유지 (끄면 무음 — 음악은 캡컷에서)'),
        bgPanel(rerender),
        bgmPanel(total, rerender),
        sfxPanel(reel, total, rerender),
        el('label', { className: 'row muted' },
          el('input', { type: 'checkbox', checked: state.audioInCapcut, style: 'width:auto', on: { change: (e) => (state.audioInCapcut = e.target.checked) } }),
          '캡컷용에도 음악·효과음 넣기'),
        previewVideo,
        el('div', { className: 'row' }, exportBtn),
        reel._preview ? el('button', { className: 'ghost small', textContent: '결과 폴더 열기', on: { click: () => window.api.reveal(reel._preview.out) } }) : null
      )
    )
  );
}

// ---------- 배경 무늬 ----------
function bgPanel(rerender) {
  const cur = state.bg;
  const choose = (b) => {
    if (b && !state.bg) {
      // 처음 고를 때: 가로 원본은 폭 맞추기, 세로 원본은 액자로 해야 배경이 보인다
      const s = state.src;
      state.layout = s && s.height > s.width ? 'frame' : 'fit';
    }
    state.bg = b;
    rerender();
  };
  const tile = (b) => el('button', {
    className: 'bg-tile' + ((cur ? cur.key : null) === (b ? b.key : null) ? ' on' : ''),
    title: b ? b.label : '배경 없음 (영상으로 꽉 채우기)',
    style: b ? `background-image:url("${b.url}")` : '',
    textContent: b ? '' : '없음',
    on: { click: () => choose(b) },
  });
  const box = el('div', { className: 'bgm' },
    el('h3', { textContent: '🖼 배경' + (cur ? ` · ${cur.label}` : '') }),
    el('div', { className: 'bg-grid' },
      tile(null),
      state.bgLib.map(tile),
      state.customBg.map(tile),
      el('button', { className: 'bg-tile add', title: '내 이미지 파일로 배경 넣기', textContent: '+', on: { click: async () => {
        try {
          const b = await window.api.pickBg();
          if (!b) return;
          if (!state.customBg.some((x) => x.key === b.key)) state.customBg.push(b);
          choose(b);
        } catch (e) { log(errMsg(e), true); }
      } } })));
  if (cur) {
    box.append(el('label', { className: 'row' }, el('span', { style: 'white-space:nowrap', textContent: '영상 배치' }),
      el('select', { on: { change: (e) => { state.layout = e.target.value; rerender(); } } },
        Object.entries(state.layouts).filter(([k]) => k !== 'fill')
          .map(([k, t]) => el('option', { value: k, textContent: t, selected: state.layout === k })))));
    box.append(el('div', { className: 'muted', textContent: '배경은 캡컷용에도 같이 들어가요.' }));
  }
  return box;
}

// ---------- 배경음악 ----------
function bgmPanel(total, rerender) {
  const b = state.bgm;
  const box = el('div', { className: 'bgm' }, el('h3', { textContent: '🎵 배경음악' }));
  if (!b) {
    box.append(
      el('button', { textContent: '음악 파일 고르기', on: { click: async () => {
        try {
          const m = await window.api.pickBgm();
          if (!m) return;
          state.bgm = { ...m, start: 0, volume: 0.25, duck: true };
          log(`배경음악: ${m.name} (${m.duration.toFixed(0)}초)`);
          rerender();
        } catch (e) { log(errMsg(e), true); }
      } } }),
      el('div', { className: 'muted', textContent: 'mp3·m4a·wav. 저작권 있는 곡은 인스타에서 음소거될 수 있어요.' })
    );
    return box;
  }
  const stopListen = () => { bgmAudio.pause(); };
  const volLabel = el('span', { className: 'muted', textContent: `${Math.round(b.volume * 100)}%` });
  box.append(
    el('div', { className: 'row between' },
      el('span', { className: 'bgm-name', textContent: b.name, title: b.path }),
      el('button', { className: 'small ghost', textContent: '빼기', on: { click: () => { stopListen(); state.bgm = null; rerender(); } } })),
    el('label', { className: 'row' }, '시작 위치',
      el('input', { type: 'number', step: '0.5', min: '0', max: String(Math.max(0, b.duration - 1)), value: b.start, style: 'width:80px',
        on: { change: (e) => { b.start = Math.min(Math.max(0, parseFloat(e.target.value) || 0), Math.max(0, b.duration - 1)); e.target.value = b.start; } } }),
      el('span', { className: 'muted', textContent: `초 / ${b.duration.toFixed(0)}초` })),
    el('div', { className: 'row' },
      el('button', { className: 'small', textContent: `▶ ${total}초 들어보기`, on: { click: () => {
        bgmAudio.src = b.url;
        bgmAudio.volume = 0.8; // 구간 고르기용. 실제 음량은 미리보기 영상으로 확인
        bgmAudio.currentTime = b.start;
        bgmAudio.play();
        clearTimeout(bgmAudio._t);
        bgmAudio._t = setTimeout(stopListen, total * 1000);
      } } }),
      el('button', { className: 'small', textContent: '■', on: { click: stopListen } }),
      el('button', { className: 'small', textContent: '지금 들리는 곳부터', title: '들어보다가 마음에 드는 곳에서 누르면 시작 위치가 돼요', on: { click: () => {
        if (!bgmAudio.src) return;
        b.start = Math.round(bgmAudio.currentTime * 2) / 2;
        rerender();
      } } })),
    el('label', { className: 'row' }, '음량',
      el('input', { type: 'range', min: '0', max: '60', step: '1', value: Math.round(b.volume * 100), on: { input: (e) => { b.volume = Number(e.target.value) / 100; volLabel.textContent = `${e.target.value}%`; } } }),
      volLabel),
    el('label', { className: 'row muted' },
      el('input', { type: 'checkbox', checked: b.duck, style: 'width:auto', on: { change: (e) => (b.duck = e.target.checked) } }),
      '말할 때 음악 자동으로 줄이기')
  );
  return box;
}

// ---------- 자막 등장 효과 ----------
function animDefaults(reel) {
  reel.caption_anim = { hook: 'none', body: 'none', ...(reel.caption_anim || {}) };
  const sel = (key) => el('select', { style: 'width:auto', on: { change: (e) => (reel.caption_anim[key] = e.target.value) } },
    Object.entries(state.anims).map(([v, t]) => el('option', { value: v, textContent: t, selected: reel.caption_anim[key] === v })));
  return el('div', { className: 'row anim-row' },
    el('span', { className: 'muted', textContent: '등장 효과 — 훅' }), sel('hook'),
    el('span', { className: 'muted', textContent: '본문·마무리' }), sel('body'),
    el('span', { className: 'muted', title: 'brain/skills/shorts-edit 규칙 4', textContent: '(편집 가이드 기본: 없음)' }));
}

// ---------- 효과음 ----------
function sfxUrl(sound) {
  const lib = state.sfxLib.find((x) => x.key === sound);
  if (lib) return lib.url;
  const mine = state.customSfx.find((x) => x.path === sound);
  return mine ? mine.url : null;
}

function playSfx(sound, volume) {
  const url = sfxUrl(sound);
  if (!url) return;
  sfxAudio.src = url;
  sfxAudio.volume = Math.min(1, volume);
  sfxAudio.play();
}

function sfxPanel(reel, total, rerender) {
  reel.sfx = reel.sfx || [];
  const box = el('div', { className: 'bgm' }, el('h3', { textContent: '🔔 효과음' }));
  const options = (cur) => [
    ...state.sfxLib.map((x) => el('option', { value: x.key, textContent: x.label, selected: cur === x.key })),
    ...state.customSfx.map((x) => el('option', { value: x.path, textContent: `내 파일: ${x.name}`, selected: cur === x.path })),
    // 계획에 내 파일 경로가 있는데 목록에 없을 때
    ...(cur && !sfxUrl(cur) && !state.sfxLib.some((x) => x.key === cur) ? [el('option', { value: cur, textContent: cur.split(/[\\/]/).pop(), selected: true })] : []),
    el('option', { value: '__file', textContent: '내 파일 고르기…' }),
  ];

  reel.sfx.forEach((fx, i) => {
    box.append(
      el('div', { className: 'sfx-item', title: fx.reason || '' },
        el('div', { className: 'row sfx-row' },
        el('input', { type: 'number', step: '0.1', min: '0', max: String(total), value: fx.at, style: 'width:64px',
          on: { change: (e) => { fx.at = r2(Math.min(Math.max(0, parseFloat(e.target.value) || 0), total)); reel.sfx.sort((a, b) => a.at - b.at); rerender(); } } }),
        el('span', { className: 'muted', textContent: '초' }),
        el('select', { on: { change: async (e) => {
          if (e.target.value !== '__file') { fx.sound = e.target.value; playSfx(fx.sound, fx.volume); return; }
          try {
            const f = await window.api.pickSfx();
            if (f) {
              if (!state.customSfx.some((x) => x.path === f.path)) state.customSfx.push(f);
              fx.sound = f.path;
            }
          } catch (err) { log(errMsg(err), true); }
          rerender();
        } } }, options(fx.sound))),
        el('div', { className: 'row sfx-row' },
          el('span', { className: 'muted', textContent: '음량' }),
        el('input', { type: 'range', min: '0', max: '120', value: Math.round((fx.volume ?? 0.6) * 100), title: '음량', style: 'flex:1',
          on: { change: (e) => { fx.volume = Number(e.target.value) / 100; playSfx(fx.sound, fx.volume); } } }),
        el('button', { className: 'small', textContent: '▶', title: '들어보기', on: { click: () => playSfx(fx.sound, fx.volume ?? 0.6) } }),
        el('button', { className: 'small', textContent: '✕', on: { click: () => { reel.sfx.splice(i, 1); rerender(); } } }))
      )
    );
  });
  if (!reel.sfx.length) box.append(el('div', { className: 'muted', textContent: '없음. 컷 목록의 🔔 로 컷 시작에 바로 넣을 수 있어요.' }));
  box.append(el('button', { className: 'small', textContent: '+ 효과음 추가', on: { click: () => {
    const last = reel.sfx.at(-1);
    reel.sfx.push({ at: last ? Math.min(total, r2(last.at + 1)) : 0, sound: 'pop', volume: 0.6, reason: '' });
    rerender();
  } } }));
  return box;
}

// 스크린샷용 데모 (API 호출 없음)
window.__demo = () => {
  state.src = { src: '/demo.mp4', url: '', name: 'demo.mp4', duration: 42 };
  $('srcName').textContent = 'IMG_2031.MOV · 42.0초 · 1080×1920';
  $('planBtn').disabled = false;
  log('장면 사진 뽑는 중… (원본 42.0초)');
  log('Claude가 장면 48장을 보고 편집 계획을 짜는 중… (보통 30초~2분)');
  log('완료: 릴스 2개');
  state.plan = {
    summary: '립 틴트 2개를 들고 보여준 뒤 손목에 발색하는 장면. 자연광, 흰 책상.',
    reels: [{
      product_name: '쥬시래스팅 틴트\n25 베어그레이프',
      target_and_save_point: '여쿨인데 MLBB 립이 다 칙칙해 보였던 사람 — 발색 비교용으로 저장',
      clips: [
        { start: 31.2, end: 32.8, role: 'hook', note: '입술 발색 클로즈업' },
        { start: 4.0, end: 6.2, role: 'show', note: '제품 들고 흔들기' },
        { start: 9.5, end: 11.9, role: 'swatch', note: '손목 한 줄 발색' },
        { start: 13.0, end: 14.6, role: 'result', note: '손목 문지른 결과' },
        { start: 31.2, end: 32.4, role: 'ending', note: '첫 컷으로 루프' },
      ],
      captions: [
        { start: 0, end: 1.6, style: 'hook', text: '– 여쿨 필수 –\n칙칙함 0% 포도색' },
        { start: 1.6, end: 3.8, style: 'body', text: '물기 많은 틴트인데\n한 번에 이 정도' },
        { start: 3.8, end: 6.2, style: 'body', text: '문질러도\n회색빛 안 돌아요' },
        { start: 6.2, end: 8.0, style: 'ending', text: '저장해두고\n올영 갈 때 꺼내보기' },
      ],
      instagram_caption: '여쿨인데 포도색 립 다 칙칙했던 사람?\n이건 물기 덕분에 회색빛이 안 돌아요.\n손목 발색 → 입술까지 9초 컷.\n👉 저장해두고 올영 갈 때 꺼내보세요',
      hashtags: ['#여쿨립', '#여름쿨톤', '#틴트추천', '#립발색', '#MLBB'],
      caption_anim: { hook: 'pop', body: 'none' },
      sfx: [{ at: 0, sound: 'sparkle', volume: 0.6, reason: '훅 첫 화면' }, { at: 5.8, sound: 'ding', volume: 0.6, reason: '발색 결과가 처음 보이는 컷' }],
      shooting_tips: ['손목 발색은 창가 쪽 자연광에서 30cm 거리로', '제품 라벨이 화면 정면을 보게 1초 멈추기'],
    }, { product_name: '', target_and_save_point: '', clips: [{ start: 20, end: 22, role: 'show', note: '' }], captions: [], instagram_caption: '', hashtags: [], shooting_tips: [] }],
  };
  state.bg = state.bgLib.find((b) => b.key === 'burgundy-heart') || null; state.layout = 'fit';
  state.bgm = { path: '/demo/song.mp3', url: '', name: '여름 플레이리스트 - 산뜻한 기타.mp3', duration: 154, start: 12, volume: 0.25, duck: true };
  $('transcriptBox').classList.remove('hidden');
  setTranscript({ segments: [
    { start: 2.1, end: 5.4, text: '오늘은 쥬시래스팅 틴트 25호 베어그레이프 보여드릴게요.' },
    { start: 9.4, end: 12.0, text: '손목에 한 번만 그어볼게요.' },
    { start: 12.9, end: 15.2, text: '문질러도 회색빛이 하나도 안 돌죠?' },
    { start: 30.8, end: 33.1, text: '여쿨이면 이건 꼭 발라보세요.' },
  ] });
  renderAll();
};

refreshKey();
