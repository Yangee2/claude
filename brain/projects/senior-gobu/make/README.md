# 1편 제작 방법 (2026-12-28)
- 음성: Qwen3-TTS 1.7B (Apache 2.0). VoiceDesign으로 만든 순자 목소리가 `sunja_voice.flac`, Base 모델로 이 목소리를 복제해 읽는다.
- 그림: FLUX.2 klein 4B (Apache 2.0), diffusers, 4스텝.
- 배경음·도어락 소리: `build.py`, `extra.py` 에서 직접 합성.
- 순서: tts2.py → level.py → chk.py(받아쓰기 대조) → img.py → extra.py → build.py → render.py. 쇼츠는 build.py s, render.py s.
- 모델은 `m/`, 결과는 `wav/ img/ out/` 폴더를 쓴다. 음성용(huggingface-hub 1.0 미만)과 그림용 파이썬 환경을 따로 만든다.
- 음성·그림을 동시에 돌리면 크게 느려진다. 하나씩 돌린다. CPU 4개에서 음성 약 15분, 그림 1장 약 45초.
- extra.py 는 1편 전용(수첩 글씨, 썸네일). ref/fix3.wav, fix5.wav 는 다시 읽힌 문장, old/g2blank.png 는 빈 수첩 그림이다.
- 숫자(삼십만/삼백만)는 잘못 읽힐 수 있으니 반드시 대조한다.
- 2026-12-28 목소리 고정: 문장별로 따로 만들면 음높이가 141~252Hz로 흔들려 다른 사람처럼 들린다(사용자 지적). 반드시 문단째 읽히고(tts2.py) 음높이를 맞춘다(level.py). 이웃 문장 차이 3반음 이하가 기준. tts_old.py 는 옛 방식이라 쓰지 않는다.
- 2026-12-29 배역별 목소리: 시어머니 60대(voice_gm.flac), 며느리 30대(voice_dl.flac). story.py 의 NARR/ROLE 로 줄마다 배역을 정하고 tts3.py → level3.py 로 만든다. tts2.py, level.py, spk.py 의 유사도는 화자를 구분하지 못하니 쓰지 않는다. 화자 검사는 sv.py(WeSpeaker ResNet34)로 한다.
- 4편부터: voice_si.py 로 시누이(40대) 목소리를 만들고, phone.py 로 story.py 의 PHONE 줄(녹음 재생)을 전화기 소리로 바꾼다. 순서는 tts3.py → level3.py → chk.py → phone.py.
- 2026-12-30 새 배역 목소리는 voice_pick.py + voice_si.json/voice_mm.json 으로 만든다(voice_si.py, voice_mm.py 는 옛 방식). 처음 만든 시누이 목소리는 복제하면 며느리 목소리로 끌려가(며느리와 일치도 0.7~0.8) 새로 골랐다(0.2~0.5). 줄마다 자기 배역 일치도가 다른 배역보다 높은지 꼭 확인한다.
- 2026-12-30 "네가"는 "내가"와 똑같이 들려 뜻이 바뀐다. tts3.py 가 소리만 "니가"로 읽히고 자막은 "네가"로 둔다.
- 2026-12-30 5편: 친정어머니 목소리는 voice_mm.flac. 자막이 어색하게 끊기면 build.py 의 BAD 에 앞말을 더한다. 렌더 전에 자막 목록을 먼저 읽어본다. 글자 없는 그림이 필요하면 간판·벽 액자가 나올 배경을 피하고, 두 사람 장면은 인원과 옷을 문장으로 분명히 적는다.
- 2026-12-30 6편부터: 장면 그림 설명만 shots_epNN.py 에 쓰고 mk.py 로 대본(epNN.md)과 합쳐 story.py 를 만든다(글을 옮겨 적지 않아도 된다). 이름·통장 글씨는 그림에 나중에 써넣는다.

## 2026-12-30 덧붙임 (12편)
- `img.py`: 그림 문구 앞에 `@`를 붙이면 야외 장면으로 그린다(공통 문구의 "plain bare walls"를 빼서 바다·마당이 방처럼 나오지 않는다)
- `reline.py`: 발음이 뭉개진 줄만 다시 읽힌다. 소리 나는 대로 적으면 잘 읽는다(밭일 → 반닐). 자막은 원래 글자 그대로다
