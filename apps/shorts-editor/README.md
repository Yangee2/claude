# Claude 쇼츠 편집기

원본 영상을 넣으면 Claude가 장면을 보고 **9초 릴스 초벌 편집**(컷 순서, 훅, 자막 B 스타일, 캡션)을 짜고, FFmpeg로 1080×1920 영상을 만들어 주는 PC 데스크톱 앱.
마무리(음악, 효과)는 캡컷에서 한다.

## 흐름
1. 원본 영상 고르기 (+ 메모: 제품명, 꼭 넣을 말)
2. **Claude로 초벌 편집하기** → 원본에서 장면 사진 최대 48장을 뽑아 Claude(`claude-opus-5-5`)에 보냄 → 릴스 계획(JSON)
   - 제품이 여러 개면 제품마다 릴스 1개
3. 컷 시작/끝, 순서, 자막 문구를 화면에서 고침
4. **미리보기 만들기** → 자막을 입힌 영상 (`원본폴더/편집결과/…_미리보기.mp4`)
5. **캡컷용 내보내기** → 자막 없는 영상 + `.srt` (캡컷에서 자막 가져오기로 불러와 폰트·음악 마무리)

편집 규칙은 `src/core/rules.js` (brain/instagram-rules.md, brain/skills/shorts-edit/SKILL.md 요약),
자막 위치·색은 `src/core/subtitles.js` 에 있다. 규칙 파일이 바뀌면 이 두 파일도 같이 고친다.

## 처음 설치 (내 PC에서 한 번)
1. [Node.js](https://nodejs.org) LTS 설치
2. 이 저장소를 받은 뒤 터미널에서:

```bash
cd apps/shorts-editor
```

```bash
npm install
```

```bash
npm start
```

3. 앱 오른쪽 위 **API 키 설정**에 Claude API 키를 넣는다 (platform.claude.com → API Keys에서 발급). 키는 그 PC에만 암호화해 저장된다.

설치 파일(.exe/.dmg)로 만들려면 그 PC에서 `npx electron-builder` (Windows용은 Windows에서, Mac용은 Mac에서).

## 비용
요청 1번 = 장면 사진 최대 48장 + 편집 계획. Opus 5.5 기준 대략 1~2만 토큰 입력, 몇천 토큰 출력이라 **1회 약 0.1달러(150원 안팎)**. 실제 사용량은 실행 기록 창에 토큰 수로 표시된다.

## 확인용
```bash
npm run smoke
```
API 없이 테스트 영상으로 컷·자막·출력 파이프라인만 확인한다.

## 한계 (v0.1)
- 소리(내레이션)는 듣지 않고 화면만 본다. 원본 소리는 기본 무음 처리 (체크하면 유지).
- 원본이 길수록 장면 간격이 넓어진다(최대 48장). 3분 넘는 원본은 미리 잘라 넣는 게 정확하다.
- 폰트는 개구체 Bold(OFL, `fonts/`) 하나. 캡컷에서 바꾸려면 캡컷용 내보내기를 쓴다.
