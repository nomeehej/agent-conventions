---
title: Report Failures Flakes and Executed Scope
titleKo: 실행 범위와 실패, 재시도, 미실행 상태의 구분 보고
impact: HIGH
impactDescription: 미실행과 재시도 통과를 성공으로 섞거나 오래된 결과서를 새 근거로 쓰지 않습니다
appliesWhen:
  - 테스트를 실행하고 그 결과를 보고할 때
  - 실패한 테스트를 고치거나 지울 때
  - 결과서, 커버리지, skip, 조건부 실행, retry, CI 종료 코드를 추가하거나 바꿀 때
tags: testing, verification
---

## Report Failures Flakes and Executed Scope

**Impact: HIGH (미실행과 재시도 통과를 성공으로 섞거나 오래된 결과서를 새 근거로 쓰지 않습니다)**

실행한 명령, 범위와 환경, 최초 통과, 재시도 통과, 실패, 미실행을 구분합니다.
재시도와 timeout을 늘렸을 뿐이면 불안정한 원인을 해결했다고 보고하지 않습니다.

| 결과 | 처리 |
| --- | --- |
| `skip`, `fixme`, 알려진 실패 | 이유와 추적 대상을 남기고 통과 수에 섞지 않습니다 |
| 실행 조건이 없으면 건너뛰는 테스트(Docker 이미지, 외부 도구) | 로컬에서만 건너뜁니다. CI에서는 조건이 없으면 실패합니다. 건너뛴 채로 통과하면 그 테스트가 한 번도 실행되지 않은 것을 알 수 없습니다 |
| 결과서 생성 | 이번 실행의 결과만 사용하고 러너나 준비 단계의 실패 종료 코드를 보존합니다 |
| 커버리지 | 측정한 소스와 제외 범위, 수집기와 소스맵을 기록합니다 |

커버리지 비율은 검증이 충분하다는 근거가 아닙니다.
서로 다른 결과의 비율을 더하거나 평균 내지 않습니다.
고정된 전역 비율보다 변경한 계약과 중요한 분기의 누락을 먼저 확인합니다.
테스트를 바꾸면 그 범위와 프로젝트 필수 검사를 실행하고 미실행은 미실행으로 적습니다.

### 실패한 테스트

실패를 없애려고 테스트를 지우거나 건너뛰거나 단언을 약하게 하지 않습니다.
접근성 위반의 예외처럼 다른 규칙이 조건을 정한 예외는 그 규칙을 따릅니다.
기대값을 먼저 요구사항과 대조합니다.

| 대조한 결과 | 처리 |
| --- | --- |
| 기대값이 요구사항과 같음 | 실패의 원인이 있는 코드나 테스트의 준비를 고칩니다. 기대값은 그대로 둡니다 |
| 요구사항이 바뀌어 기대값이 낡음 | 바뀐 요구사항대로 기대값을 고칩니다 |
| 요구사항 문서와 이번 요청이 서로 어긋남 | 코드와 테스트를 고치지 않고 멈춰 보고합니다 |
| 요구사항을 확인할 수 없음 | 코드와 테스트를 고치지 않고 멈춰 보고합니다 |

참고: [Playwright 문서: 재시도와 flaky 분류](https://playwright.dev/docs/test-retries#retries),
[Vitest 문서: test.skipIf](https://vitest.dev/api/test#test-skipif),
[Martin Fowler: 테스트 커버리지](https://martinfowler.com/bliki/TestCoverage.html),
[Martin Fowler: 비결정적 테스트와 격리](https://martinfowler.com/articles/nonDeterminism.html).

**Incorrect 1 (재시도 통과와 미실행을 포함해 전체 성공으로 적습니다):**

<<< ../examples/verification-report-failures-flakes-and-executed-scope/01-incorrect.txt

**Correct 1 (실행 상태와 검증 범위를 구분해 남깁니다):**

<<< ../examples/verification-report-failures-flakes-and-executed-scope/02-correct.txt

**Incorrect 2 (코드의 결과에 맞춰 기대값을 바꾸고 통과로 보고합니다):**

<<< ../examples/verification-report-failures-flakes-and-executed-scope/03-incorrect.txt

**Correct 2 (요구사항과 어긋난 곳을 적고 고치기 전에 확인을 받습니다):**

<<< ../examples/verification-report-failures-flakes-and-executed-scope/04-correct.txt

**Incorrect 3 (Docker가 없으면 CI에서도 건너뛰고 통과로 끝납니다):**

<<< ../examples/verification-report-failures-flakes-and-executed-scope/05-incorrect.test.ts

**Correct 3 (로컬에서만 건너뛰고 CI에서는 실행해 실패를 드러냅니다):**

<<< ../examples/verification-report-failures-flakes-and-executed-scope/06-correct.test.ts
