---
title: Report Done with the Check Command
titleKo: 검사 명령 결과에 따른 완료 보고
impact: HIGH
impactDescription: 끝났다는 말 대신 명령의 출력으로 단계를 닫고 문서의 Plan 표를 같은 턴에 갱신하게 합니다
appliesWhen:
  - 설계 문서의 단계 구현을 끝내고 보고할 때
  - Plan 표의 상태를 Done으로 바꿀 때
requiredOnCompletion: true
tags: stage, done, report
---

## Report Done with the Check Command

**Impact: HIGH (끝났다는 말 대신 명령의 출력으로 단계를 닫고 문서의 Plan 표를 같은 턴에 갱신하게 합니다)**

단계를 끝내면 Plan 표의 `Check` 명령을 실제로 돌리고 그 출력으로 보고합니다.

| 보고 항목 | 내용 |
| --- | --- |
| 단계 | 번호와 이름 |
| 검사 | 돌린 명령과 출력 요약. 실행하지 않았으면 실행하지 않았다고 |
| 문서 | Plan 표의 `Status`를 `Done YYYY-MM-DD`로, `revised` 갱신 |
| 남은 일 | 구현 중 생긴 질의는 그 화면 설계서 `Questions` 절에, 다음 단계의 `Depends on` |

- 통과할 것이라는 추측으로 `Done`을 찍지 않습니다.
- 명령이 없는 단계는 캡처 대조 결과를 적습니다.
- 보고와 문서 갱신은 같은 턴에 합니다. 문서가 코드보다 늦으면 다음 사람이 옛 표를 믿습니다.
- 단계를 끝내지 않은 작업은 보고에 "끝낸 단계 없음"만 적습니다.
- 마지막 단계를 끝낼 때는 `Scope`의 `Done when`도 함께 닫습니다.

참고: [Scrum Guide: 완료의 정의](https://scrumguides.org/scrum-guide.html#commitment-definition-of-done),
[Google 문서 가이드: 코드와 함께 갱신](https://google.github.io/styleguide/docguide/best_practices.html).

**Incorrect 1 (명령을 돌리지 않고 끝났다고 보고하고 문서는 그대로 둡니다):**

<<< ../examples/stage-report-done-with-the-check-command/01-incorrect.markdown

**Correct 1 (검사 명령의 출력으로 보고하고 Plan 표를 같은 턴에 갱신합니다):**

<<< ../examples/stage-report-done-with-the-check-command/02-correct.markdown
