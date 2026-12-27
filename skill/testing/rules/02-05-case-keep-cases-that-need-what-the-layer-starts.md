---
title: Keep Cases That Need What the Layer Starts
titleKo: 층마다 남기는 사례와 남기지 않는 사례의 기준
impact: HIGH
impactDescription: 무거운 층에는 그 층에서만 보이는 사례가 남고 같은 규칙을 여러 층에서 다시 확인하지 않습니다
appliesWhen:
  - 부품, 화면, 앱과 DB, 프로세스, 브라우저를 시작하는 테스트에 사례를 더하거나 줄일 때
  - 기존 사례를 다른 층으로 옮길 때
  - 제외: 기존 사례의 제목, 단언, 입력값만 고치는 경우
tags: testing, case, scope
---

## Keep Cases That Need What the Layer Starts

**Impact: HIGH (무거운 층에는 그 층에서만 보이는 사례가 남고 같은 규칙을 여러 층에서 다시 확인하지 않습니다)**

사례는 그 층이 시작하는 것이 있어야 보이는 규칙만 확인합니다.
시작하는 것이 없어도 보이는 규칙은 더 가벼운 층에 둡니다.
사례의 비용은 단언의 수가 아니라 사례가 시작하는 것이 정하기 때문입니다.

### 판단 기준

| 사례가 시작하는 것 | 남기는 사례 | 남기지 않는 사례 |
| --- | --- | --- |
| 없음(함수) | 결과가 달라지는 구간마다 하나와 그 경계, 오류의 종류마다 하나 | 같은 구간을 값만 바꾼 행, 타입이 막는 입력 |
| 부품 하나 | 상태마다 달라지는 글과 조작의 결과, 키와 포커스, 접근성, 디자인의 공용 값과 비교하는 모양 | 글만 다른 변형, 상태에 따라 바뀌지 않는 글을 그대로 읽는 사례, 클래스 이름과 DOM 구조, 함수의 사례가 이미 본 계산 |
| 화면 하나 | 주소와 상태의 연결, 여러 부품이 함께 쓰는 조회, 응답에 따른 구역 | 부품 하나 안의 상태 조합, 부품의 사례가 이미 본 대기와 오류 |
| 프로세스 안의 앱과 DB | 엔드포인트의 분기마다 하나, 권한 규칙마다 하나, 요청 뒤에 남은 상태 | 같은 분기를 값만 바꾼 행, 함수의 사례가 이미 본 판정 |
| 실제 프로세스 | 명령마다 종료 코드와 출력의 흐름, 신호 처리, 설치, 실제 셸 | 인자 조합의 표, 실행 방식마다 되풀이한 같은 사례 |
| 브라우저의 앱 | 화면마다 대표 흐름 하나, 브라우저가 필요한 까닭이 있는 사례 | 읽고 누르기만 하는 사례, 반복문으로 되풀이한 진입, 화면 안의 상태 조합 |

화면을 흉내 낸 DOM에서 시작하지 않는 프로젝트는 화면 하나의 사례도 브라우저의 앱에서 실행합니다.
그 사례는 `화면 하나` 행을 따릅니다.

브라우저의 앱에서 화면이 이어졌는지 보는 대표 흐름은 읽고 누르기만 해도 화면마다 하나 남깁니다.
그 사례의 까닭은 연결입니다(`scope-state-why-a-case-needs-a-browser`).

### 표로 쓴 사례

앱과 DB, 프로세스, 브라우저를 시작하는 테스트의 표(`test.each`)는 행마다 코드의 다른 분기를 지나갑니다.
같은 분기를 값만 바꿔 지나가는 행은 그 판정을 맡은 함수의 unit 테스트로 옮깁니다.
판정이 쿼리에 있으면 옮길 함수가 없으므로 경계의 양쪽 행을 남깁니다.

### 관련 규칙

- `case-count-cases-by-rule-and-skip-useless-ones`: 사례의 수와 어느 층에서도 쓰지 않는 사례
- `scope-choose-the-smallest-reliable-boundary`: 새 사례의 층을 선택하는 순서
- `scope-assign-a-primary-layer-and-check-wiring`: 아래 층의 규칙이 이어졌는지 보는 대표 사례
- `scope-state-why-a-case-needs-a-browser`: 브라우저가 필요한 까닭
- `server-follow-handler-branches`: 엔드포인트의 분기
- `case-judge-existing-cases-with-evidence`: 이미 있는 사례를 지우거나 옮기는 판정

참고: [Ham Vocke: 테스트 피라미드의 테스트 중복 피하기](https://martinfowler.com/articles/practical-test-pyramid.html).

**Incorrect 1 (잘못된 인자 넷마다 명령의 프로세스를 띄웁니다):**

<<< ../examples/case-keep-cases-that-need-what-the-layer-starts/01-incorrect.test.ts

**Correct 1 (인자의 판정은 함수의 표가 보고 프로세스는 거절의 종료 코드와 출력을 한 번 봅니다):**

<<< ../examples/case-keep-cases-that-need-what-the-layer-starts/02-correct-1.test.ts
<<< ../examples/case-keep-cases-that-need-what-the-layer-starts/02-correct-2.test.ts

**Correct (주문 목록의 사례를 시작하는 것에 따라 나눕니다):**

<<< ../examples/case-keep-cases-that-need-what-the-layer-starts/03-correct.txt
