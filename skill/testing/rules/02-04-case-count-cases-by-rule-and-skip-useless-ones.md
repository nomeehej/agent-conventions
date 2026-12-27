---
title: Count Cases by Rule and Skip Useless Ones
titleKo: 지키는 규칙 단위의 사례 수와 쓰지 않거나 지우는 사례의 기준
impact: HIGH
impactDescription: 테스트의 수가 지키는 규칙의 수를 따르고, 깨진 테스트마다 무엇이 고장 났는지 알 수 있습니다
appliesWhen:
  - 테스트 사례를 더하거나 줄일 때
  - 사례를 얼마나 쓸지 정할 때
  - 되풀이하는 사례를 정리할 때
  - 제외: 기존 사례의 제목, 단언, 입력값만 고치는 경우
tags: testing, case
---

## Count Cases by Rule and Skip Useless Ones

**Impact: HIGH (테스트의 수가 지키는 규칙의 수를 따르고, 깨진 테스트마다 무엇이 고장 났는지 알 수 있습니다)**

사례를 쓰기 전에 이 사례가 깨지면 무엇을 알게 되는지 묻습니다.
답이 없는 사례는 쓰지 않습니다.
쓰는 사례는 규칙 하나에서 결과가 달라지는 구간마다 하나와 그 경계에 둡니다.
실행 경계가 무거울수록 성기게 씁니다.

### 쓰지 않는 사례

| 쓰지 않는 사례 | 이유 |
| --- | --- |
| 코드에 적힌 값을 그대로 다시 적는 사례 | 값을 바꾸면 테스트도 같이 바꿀 뿐입니다. 동작이 맞는지는 알 수 없습니다 |
| 조건이 없어 틀릴 수 없는 코드의 사례(그대로 넘기는 함수, 상수) | 깨질 수 없습니다 |
| 라이브러리, 프레임워크, 생성된 코드의 동작을 보는 사례 | 프로젝트가 만든 규칙이 아닙니다 |
| 같은 규칙을 결과가 같은 값으로 되풀이하는 사례 | 둘째 사례부터는 새로 알게 되는 것이 없습니다 |
| 더 가벼운 실행 경계가 이미 본 규칙을 다시 보는 사례 | 같은 고장을 두 곳이 알립니다. 무거운 쪽은 더 느립니다(`scope-assign-a-primary-layer-and-check-wiring`) |

### 사례의 수

쓰는 사례의 수는 규칙의 종류가 정합니다.

| 규칙의 종류 | 사례 |
| --- | --- |
| 조건 없이 결과가 하나인 규칙 | 하나 |
| 값의 구간에 따라 결과가 달라지는 규칙 | 구간마다 하나와 경계의 양쪽(`case-cover-relevant-states-and-boundaries`) |
| 조건 여럿의 조합이 결과를 정하는 규칙 | 결과가 달라지는 조합마다 하나. 가능한 조합을 모두 쓰지 않습니다 |
| 결과를 바꾸지 않는 축(테마, 창 크기, 언어) | 한 번. 그 축으로 되풀이하지 않습니다 |
| 실패와 오류 | 코드가 다르게 처리하는 종류마다 하나(`case-cover-relevant-states-and-boundaries`) |

돈, 권한, 데이터 손실처럼 고장의 값이 큰 규칙은 더 촘촘하게 씁니다.
그때도 가장 가벼운 실행 경계에서 사례를 늘립니다.

앱과 DB, 프로세스, 브라우저를 시작하는 테스트의 표는 행마다 코드의 다른 분기를 지나갑니다.
같은 분기를 값만 바꿔 지나가는 행은 그 판정을 맡은 함수의 unit 테스트로 옮깁니다.
판정이 쿼리에 있으면 옮길 함수가 없으므로 경계의 양쪽 행을 남깁니다.

사례의 수와 커버리지 수치는 목표로 삼지 않습니다.
기대값은 구현을 보지 않고 적습니다(`case-derive-expectations-from-independent-contracts`).

### 사례 하나의 길이

사례 하나의 길이는 실행 경계를 따릅니다.

| 실행 경계 | 세는 단위 | 사례 하나 |
| --- | --- | --- |
| unit | 규칙의 구간과 경계 | 입력 하나와 결과 하나. 표(`test.each`)로 묶습니다 |
| component | 뜻이 다른 상태와 조작 | 상태 하나를 그리고, 그 상태의 표시와 조작을 함께 봅니다 |
| integration | 화면 안에서 부품이 이어지는 흐름 | 사용자의 흐름 하나를 끝까지 따라가며 단언을 여럿 둡니다(`case-describe-one-observable-behavior`) |
| 앱 E2E | 화면 사이의 여정과 배선 | 여정 하나. 화면 안의 상태 조합은 넣지 않습니다 |

브라우저를 여는 사례는 단언 하나마다 나누지 않습니다.
준비가 비싸기 때문입니다.
같은 흐름의 단계는 `case-describe-one-observable-behavior`대로 `test.step`으로 나눕니다.

### 지우거나 합치기 전의 증거

사례를 지우거나 합치기 전에 그 사례가 잡던 고장과 그 고장을 잡는 남은 사례의 이름을 변경 설명에 적습니다.
잡을 고장이 없는 사례와 기한이 지난 사례는 그 이유만 적습니다.

```mermaid
flowchart LR
	q1{"잡을 고장이 없거나<br>더는 생기지 않는가?"} -- 예 --> r1("지움")
	q1 -- 아니요 --> q2{"그 고장을 잡는<br>남은 사례의 이름을<br>말할 수 있는가?"} -- 예 --> r1
	q2 -- 아니요 --> q3{"고장을 일부러 넣으면<br>남은 사례가<br>실패하는가?"} -- 예 --> r1
	q3 -- 아니요 --> r2("남김")
```

일부러 넣은 고장은 확인한 뒤 되돌립니다.
커버리지가 겹친다는 것과 실패한 적이 없다는 것은 증거가 아닙니다.
같은 코드를 지나가도 단언하는 결과가 다를 수 있기 때문입니다.
고장을 잡는 남은 사례가 있어도 그 사례에 없는 단언은 옮긴 뒤에 지웁니다.

### 기한이 있는 사례

끝난 migration과 없앤 기능을 확인하는 사례는 그 고장이 아직 생길 수 있는 동안만 둡니다.
지우는 날과 이유를 제목 위 주석에 적고 그날이 지나면 지웁니다.

참고: [ISTQB CTFL 4.2: 블랙박스 테스트 기법](https://astqb.org/4-2-black-box-test-techniques/),
[Kent C. Dodds: 적고 긴 테스트 쓰기](https://kentcdodds.com/blog/write-fewer-longer-tests),
[Google Testing Blog: 변경만 감지하는
해로운 테스트](https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html).

**Incorrect 1 (건수 표시 규칙 하나를 테마 둘과 값 다섯으로 되풀이해 화면을 열 번 엽니다):**

<<< ../examples/case-count-cases-by-rule-and-skip-useless-ones/01-incorrect.test.ts

**Correct 1 (구간 셋과 그 경계를 가장 가벼운 실행 경계에서 표 하나로 봅니다):**

<<< ../examples/case-count-cases-by-rule-and-skip-useless-ones/02-correct.test.ts

**Incorrect 2 (커버리지와 실패 이력만 보고 사례를 지웁니다):**

<<< ../examples/case-count-cases-by-rule-and-skip-useless-ones/03-incorrect.txt

**Correct 2 (지운 사례마다 잡던 고장과 남은 사례를 적습니다):**

<<< ../examples/case-count-cases-by-rule-and-skip-useless-ones/04-correct.txt

**Correct (화면에서는 건수 표시가 목록과 이어졌는지를 흐름 하나로 봅니다):**

<<< ../examples/case-count-cases-by-rule-and-skip-useless-ones/05-correct.test.ts
