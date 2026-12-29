---
title: Keep Only Step Functions in Test Bodies
titleKo: 주석이 없는 테스트의 본문
impact: MEDIUM
impactDescription: 테스트의 단계가 코드와 실행 보고서에 같은 문장으로 남습니다
appliesWhen:
  - 테스트의 본문에 주석을 추가하거나 고칠 때
  - 테스트의 지원 파일에 함수나 상수를 추가할 때
requiresSelected: place-write-comments-only-in-boxes
tags: comments, tests
---

## Keep Only Step Functions in Test Bodies

**Impact: MEDIUM (테스트의 단계가 코드와 실행 보고서에 같은 문장으로 남습니다)**

테스트의 본문에는 주석을 두지 않습니다.
준비, 실행, 확인의 단계는 `Given`, `When`, `Then` 함수로 적습니다.

| 파일 | 주석 |
| --- | --- |
| 테스트의 본문 | 두지 않습니다. 확인하는 동작은 테스트의 이름에 적습니다 |
| 테스트 데이터, 모의 서버, 도우미 함수 | 다른 파일과 같은 상자를 둡니다 |

- `test(…)`와 `describe(…)`의 위에는 상자를 두지 않습니다.
- `test.use(…)` 같은 설정에 제약이 있으면 그 설정의 위에 상자를 둡니다.
- 단계 함수를 어디에 두고 언제 쓰는지는 프로젝트의 테스트 규칙이 정합니다.

**Incorrect 1 (시작하는 상태를 주석으로 적습니다):**

<<< ../examples/test-keep-only-step-functions-in-test-bodies/01-incorrect.test.ts

**Correct 1 (시작하는 상태를 `Given`으로 적습니다):**

<<< ../examples/test-keep-only-step-functions-in-test-bodies/02-correct.test.ts

**Correct (테스트 데이터를 만드는 함수에는 상자를 둡니다):**

<<< ../examples/test-keep-only-step-functions-in-test-bodies/03-correct.ts
