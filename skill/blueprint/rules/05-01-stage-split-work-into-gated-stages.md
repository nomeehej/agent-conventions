---
title: Split Work into Gated Stages
titleKo: 구현 단계 분할과 차단 표시
impact: HIGH
impactDescription: 어느 단계를 지금 시작할 수 있고 무엇이 막는지 한 표로 보이게 합니다
appliesWhen:
  - 화면 설계서의 Plan 절을 쓸 때
  - 구현 순서를 정하거나 바꿀 때
  - 제외: 설계 문서의 단계 표가 없는 작업 계획인 경우
tags: stage, gate, plan
---

## Split Work into Gated Stages

**Impact: HIGH (어느 단계를 지금 시작할 수 있고 무엇이 막는지 한 표로 보이게 합니다)**

구현은 화면 설계서 요약부의 `Plan` 절에 단계 표로 나눕니다.
단계마다 끝났음을 보이는 검사 명령 하나를 둡니다.

### 구성

단계 표는 구현 전에는 계획이고 구현 중에는 진행표입니다.

| 단계 | 내용 |
| --- | --- |
| 0 준비 | 부품 승격, 새 ui 부품, 동작 확인용 임시 코드 |
| 1부터 | 화면 구역 하나씩. 지금 spec 위 mock으로 |
| 연동 | BE가 주는 대로 spec 재생성, 깨진 곳 수정, 숨긴 열 보이기 |
| 검증 | 테스트, 캡처 대조, 사용자 확인 |

### 판단 기준

```mermaid
flowchart LR
	q1{"코드가 답에 따라 달라지고<br>Fallback이 없는 질의가 있는가?"} -- 예 --> r1("Blocked,<br>그 질의 링크")
	q1 -- 아니요 --> q2{"선행 단계가<br>끝났는가?"} -- 아니요 --> r2("Blocked,<br>앞 단계 번호")
	q2 -- 예 --> q3{"BE가 줘야<br>시작하는가?"} -- 예 --> r3("Waiting on BE,<br>연동 단계로")
	q3 -- 아니요 --> r4("Ready, 끝나면 Check<br>명령으로 Done")
```

### 표 칸

표 칸은 `Stage`, `Work`, `Depends on`, `Check`, `Status`입니다.

| 칸 | 쓰는 법 |
| --- | --- |
| `Depends on` | 막는 질의 번호 링크. 선행 단계가 안 끝났으면 그 단계 번호 |
| `Check` | 끝났음을 보이는 명령 하나. 명령이 없으면 `캡처 대조` |
| `Status` | `Ready`, `Blocked`, `Waiting on BE`, `Done YYYY-MM-DD`. 선행 단계가 안 끝났으면 `Blocked` |

### 유의 사항

- 기다리는 질의가 있는 단계는 `Depends on`에 그 질의 링크를 둡니다.
- 막는 질의는 그 단계의 코드가 답에 따라 달라지고 `Fallback`이 없는 질의입니다.
- 여러 단계를 막는 질의는 가장 이른 단계의 `Depends on`에 둡니다.
- BE 대기는 막힘으로 세지 않고 `Waiting on BE`로 연동 단계에 둡니다.
- 단계 표 아래에 막는 단계와 `Questions` 절 링크를 한 줄로 둡니다.
- FE 코드가 0줄인 확인 거리와 BE가 줄 필드는 필요할 때만 표 아래 `### Follow-up`, `### Expected from BE`로 둡니다.
- 표 머리에는 `Blocked by`처럼 상태 어휘가 든 말을 쓰지 않고 `Depends on`을 씁니다. 상태 칸과 헷갈리기 때문입니다.

참고: [Scrum Guide: 완료의 정의](https://scrumguides.org/scrum-guide.html#commitment-definition-of-done).

**Incorrect 1 (차단 표시가 없는 할 일 목록이라 무엇부터 시작할 수 있는지 알 수 없습니다):**

<<< ../examples/stage-split-work-into-gated-stages/01-incorrect.markdown

**Correct 1 (단계마다 막는 질의와 검사 명령을 둔 표입니다):**

<<< ../examples/stage-split-work-into-gated-stages/02-correct.markdown
