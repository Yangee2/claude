# brain

AI 에이전트용 개인 메모리 시스템. 구조는 Greg Isenberg의 "How to get dangerously good with AI agents" 가이드를 따른다.

```
brain/
  AGENTS.md     에이전트 규칙 (가장 중요)
  me.md         나는 누구인가
  voice.md      내 말투
  facts.md      말해도 되는 사실
  decisions.md  결정 기록
  taste.md      취향과 기준
  inbox.md      임시 메모
  people/       사람별 한 페이지
  projects/     프로젝트별 한 페이지
  skills/       반복 작업 지침 (skills/<이름>/SKILL.md)
  evals/        스킬 테스트 (evals/<이름>/cases, grader.md)
  briefs/       작업 브리프 보관
  proposed/     밤마다 에이전트가 제안하는 변경안 (승인 전)
```

다음 할 일: me.md / voice.md / facts.md 인터뷰 → 가장 싫은 주간 업무를 첫 스킬로 → 그 스킬의 eval 만들기.
