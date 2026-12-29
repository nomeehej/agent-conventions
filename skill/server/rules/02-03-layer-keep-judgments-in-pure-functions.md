---
title: Keep Judgments in Pure Functions
titleKo: 순수 함수에 모으는 업무의 판단
impact: HIGH
impactDescription: 경계값과 조합을 DB 없이 표 하나로 시험합니다
appliesWhen:
  - service나 query 안에서 저장된 값과 입력을 비교해 되는지 안 되는지 정할 때
  - 저장할 값을 여러 필드나 시각으로 계산할 때
reviewWith: service-return-refusals-and-throw-failures
tags: layer, function
---

## Keep Judgments in Pure Functions

**Impact: HIGH (경계값과 조합을 DB 없이 표 하나로 시험합니다)**

되는지 안 되는지와 무엇을 쓸지는 `_function`의 순수 함수가 정합니다.
service에 남은 판단은 DB를 띄워야 시험할 수 있어서 경계값이 빠집니다.

### 판단 기준

| service 안의 분기 | 자리 |
| --- | --- |
| 행이 없음(`undefined`) | service에 둡니다 |
| 값 하나를 정해진 값이나 요청한 사람과 비교함 | 하나뿐이면 service에 둡니다. 둘째 비교가 생기면 함께 function으로 옮깁니다 |
| 시각이나 금액의 크기를 비교함 | function으로 옮깁니다 |
| 두 필드 이상을 비교함 | function으로 옮깁니다 |
| 받은 `status`로 갈림 | service에 둡니다. 판단은 이미 끝났습니다 |

부르는 service가 하나여도 옮깁니다.
층이 다르면 자기 파일을 가집니다(`layer-divide-by-what-code-depends-on`).

### 순수 함수의 조건

| 조건 | 기준 |
| --- | --- |
| 입력 | 판단에 드는 값을 모두 매개변수로 받습니다. 시각도 `now`로 받습니다 |
| 결과 | 되면 `{status: "accepted"}`에 쓸 값을 더하고, 안 되면 까닭을 이름 붙인 `status`를 돌려줍니다. 까닭이 하나뿐이면 `can…`으로 참과 거짓만 돌려줘도 됩니다 |
| 부수효과 | DB, 파일, 네트워크, 로그, 시계, 난수, 환경 값을 쓰지 않습니다 |

저장할 값의 계산도 판단과 함께 옮깁니다. 바꾼 수량에 맞춘 금액이 그 예입니다.

**Incorrect 1 (기한과 최소 금액의 판단이 service에 있어서 DB 없이는 시험하지 못합니다):**

<<< ../examples/layer-keep-judgments-in-pure-functions/01-incorrect.ts

**Correct 1 (판단을 function으로 옮기고 경계값을 표 하나로 시험합니다):**

<<< ../examples/layer-keep-judgments-in-pure-functions/02-correct-1.ts

<<< ../examples/layer-keep-judgments-in-pure-functions/02-correct-2.ts

<<< ../examples/layer-keep-judgments-in-pure-functions/02-correct-3.test.ts
