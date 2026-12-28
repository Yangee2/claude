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
