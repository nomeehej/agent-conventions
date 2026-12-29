---
title: Leave Out What the Code Shows
titleKo: 코드로 알 수 있는 내용의 생략
impact: HIGH
impactDescription: 남은 줄이 모두 코드에 없는 사실입니다
appliesWhen:
  - 주석에 적을 내용을 정하거나 이미 있는 주석을 검토할 때
  - 주석이 설명하는 코드를 고칠 때
tags: comments
---

## Leave Out What the Code Shows

**Impact: HIGH (남은 줄이 모두 코드에 없는 사실입니다)**

코드와 프레임워크의 지식으로 알 수 있는 내용은 적지 않습니다.
읽을 필요가 없는 줄이 섞이면 주의할 사실을 놓치기 때문입니다.

| 내용 | 처리 |
| --- | --- |
| 프레임워크, 라이브러리, 언어의 동작 | 적지 않습니다 |
| 코드에 있는 조건, 구현의 단계, 호출하는 API의 경로 | 적지 않습니다 |
| 예전의 동작과 바뀐 경위 | 적지 않습니다. 커밋과 기록에 남습니다 |
| 작성한 사람, 에이전트, 모델 | 적지 않습니다 |
| 이름을 옮긴 말 | 적지 않습니다. 제목은 예외입니다 |
| CSS 클래스의 구성을 설명하는 크기와 간격 | 선언에 있어도 이름 줄에 적을 수 있습니다 |
| 프레임워크를 아는 개발자가 주석 없이 잘못 고칠 사실 | `@caution`으로 적습니다 |
| 값이 없는 경우의 뜻, 비슷한 이름의 차이, 호출되는 시점 | 이름 줄에 적습니다 |

- 코드를 고치면 그 코드의 상자가 아직 맞는지 확인합니다. 맞지 않는 줄은 고치거나 지웁니다.

참고: [Google 코드 리뷰 가이드: 주석](https://google.github.io/eng-practices/review/reviewer/looking-for.html#comments).

**Incorrect 1 (코드에 있는 조건과 라이브러리의 동작을 적습니다):**

<<< ../examples/omission-leave-out-what-the-code-shows/01-incorrect.ts

**Correct 1 (호출 순서를 바꾸면 깨지는 사실만 남깁니다):**

<<< ../examples/omission-leave-out-what-the-code-shows/02-correct.ts

**Incorrect 2 (바뀐 경위와 작성한 모델을 적습니다):**

<<< ../examples/omission-leave-out-what-the-code-shows/03-incorrect.ts

**Correct 2 (지금 지켜야 하는 조건을 적습니다):**

<<< ../examples/omission-leave-out-what-the-code-shows/04-correct.ts

**Incorrect 3 (필드의 이름을 옮긴 말을 적습니다):**

<<< ../examples/omission-leave-out-what-the-code-shows/05-incorrect.ts

**Correct 3 (이름으로 알 수 없는 필드만 적습니다):**

<<< ../examples/omission-leave-out-what-the-code-shows/06-correct.ts
