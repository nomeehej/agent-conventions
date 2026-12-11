---
title: Report Done with the Check Command
titleKo: 검사 명령 결과에 따른 완료 보고
impact: HIGH
impactDescription: 끝났다는 말 대신 명령의 출력으로 단계를 닫고 설계서의 구현 단계 표를 같은 턴에 갱신하게 합니다
appliesWhen:
  - 설계서의 구현 단계를 끝내고 보고할 때
  - 구현 단계 표의 상태를 `Done`으로 바꿀 때
requiredOnCompletion: true
tags: stage, done, report
---

## Report Done with the Check Command

**Impact: HIGH (끝났다는 말 대신 명령의 출력으로 단계를 닫고 설계서의 구현 단계 표를 같은 턴에 갱신하게 합니다)**

단계를 끝내면 `[ 단계별 검사 명령 ]`의 명령을 실제로 돌리고 그 출력으로 보고합니다.

| 보고 항목 | 내용 |
| --- | --- |
| 단계 | 번호와 작업 |
| 검사 | 돌린 명령과 출력 요약. 실행하지 않았으면 실행하지 않았다고 |
| 설계서 | `[ 구현 단계 ]`에서 그 단계의 `상태`만 `Done`으로 고침. 그 단계를 선행 단계로 둔 단계의 상태를 다시 정함 |
| 남은 일 | 구현 중 생긴 질의는 그 화면 설계서 `IV. QUESTIONS`에 카드로. 다음 단계와 그 상태 |

### 유의 사항

- 통과할 것이라는 추측으로 `Done`을 적지 않습니다.
- 명령이 없는 단계는 캡처 대조 결과를 적습니다.
- 보고와 설계서 갱신은 같은 턴에 합니다. 설계서가 코드보다 늦으면 다음 사람이 옛 표를 믿습니다.
- 단계를 끝내지 않은 작업은 보고에 "끝낸 단계 없음"만 적습니다.
- 첫 단계를 시작하면 `[ 문서 정보 ]`의 상태를 `In progress`로 바꿉니다.
- 마지막 단계를 끝낼 때는 `[ 범위 및 완료 기준 ]`의 완료 기준을 대조하고 `[ 문서 정보 ]`의 상태를 `Done`으로 바꿉니다.
- 단계를 끝내도 `[ 문서 정보 ]`의 개정일은 그대로 둡니다.
- 개정일은 `structure-keep-the-body-current-and-log-revisions`에 따라 설계 내용이 바뀔 때만 고칩니다.

### 관련 규칙

- `stage-split-work-into-gated-stages`: 상태를 정하는 순서
- `verify-run-the-checks-before-handing-over`: 인계 전 설계서 검사

참고: [Scrum Guide: 완료의 정의](https://scrumguides.org/scrum-guide.html#commitment-definition-of-done),
[Google 문서 가이드: 코드와 함께 갱신](https://google.github.io/styleguide/docguide/best_practices.html).

**Incorrect 1 (명령을 돌리지 않고 끝났다고 보고하고 설계서의 상태 칸은 그대로 둡니다):**

<<< ../examples/stage-report-done-with-the-check-command/01-incorrect.txt

**Correct 1 (검사 명령의 출력으로 보고하고 구현 단계 표를 같은 턴에 갱신합니다):**

<<< ../examples/stage-report-done-with-the-check-command/02-correct.txt
