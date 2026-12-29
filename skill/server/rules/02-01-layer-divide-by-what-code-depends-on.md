---
title: Divide Layers by What Code Depends On
titleKo: 의존하는 것으로 나누는 서버의 네 층
impact: HIGH
impactDescription: 업무 규칙을 HTTP 없이 부르고 판단을 DB 없이 시험합니다
appliesWhen:
  - 서버에서 요청을 받아 읽거나 쓰는 흐름을 새로 만들거나 고칠 때
  - 핸들러, service, query 하나가 HTTP, 순서, SQL, 판단 가운데 둘 이상을 맡을 때
reviewWith: layer-import-downward-only, layer-keep-judgments-in-pure-functions
tags: layer
---

## Divide Layers by What Code Depends On

**Impact: HIGH (업무 규칙을 HTTP 없이 부르고 판단을 DB 없이 시험합니다)**

서버의 코드는 무엇에 의존하는지에 따라 route, service, query, function 네 층으로 나눕니다.
한 함수가 HTTP와 SQL을 함께 알면 같은 규칙을 타이머나 스크립트에서 부르지 못합니다.

### 구성

| 층 | 아는 것 | 맡는 일 | 하지 않는 일 |
| --- | --- | --- | --- |
| route | HTTP | 입력과 요청한 사람을 읽고, service 하나를 부르고, 결과를 상태 코드로 옮김 | 여러 동작 엮기, SQL |
| service | 업무의 순서 | 트랜잭션, 잠금 순서, 판단 호출, 후속 처리, 바깥 호출 | 상태 코드, SQL |
| query | DB | 행을 읽고 쓰고 잠금 | 거절의 까닭 정하기, 트랜잭션 열기 |
| function | 받은 값 | 판단과 계산, 응답 조립 | DB, HTTP, 시계, 환경 값 |

스키마, 상수, 타입은 바탕입니다. 동작이 없어서 어느 층이든 가져다 씁니다.
표 정의는 SQL을 적는 `_query`와 `_sql`이, 환경 값은 진입 파일이 가져다 씁니다(`layer-import-downward-only`).
후속 처리는 저장한 뒤 이어서 하는 메일, 알림, 캐시 비우기입니다.

### 요청 하나가 지나는 길

| 요청 | 길 |
| --- | --- |
| 쓰기 | route → service → query로 잠그고 읽음 → function이 판단 → query로 씀 → service가 후속 처리 → route |
| 읽기 | route → service → query → service가 볼 수 있는지 확인 → route |

행 여럿을 합쳐 응답을 만드는 function은 service가 부릅니다.
행 하나를 응답 하나로 옮기는 function은 핸들러가 부릅니다(`route-keep-handlers-to-http`).

읽기도 service를 거칩니다.
보여 줘도 되는지는 업무 규칙이고, 그 규칙의 자리가 하나여야 하기 때문입니다.
query 하나를 그대로 넘기는 얇은 service가 생기지만 route마다 바로 불러도 되는지 판단하지 않습니다.

### 파일을 나누는 기준

층이 다른 일은 부르는 곳이 하나여도 자기 파일로 나눕니다.
층이 같은 보조 함수는 `typescript/functions-give-each-function-its-own-file`을 따릅니다.
내보낸 함수 하나에서만 불리는 보조 함수는 그 파일 안에 둡니다.

참고: [Martin Fowler: Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html),
[Gary Bernhardt: 함수형 중심과 명령형
껍데기](https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell).

**Incorrect 1 (핸들러 하나가 HTTP, 순서, SQL, 판단을 모두 맡습니다):**

<<< ../examples/layer-divide-by-what-code-depends-on/01-incorrect.ts

**Correct 1 (route는 HTTP, service는 순서, function은 판단, query는 SQL만 맡습니다):**

<<< ../examples/layer-divide-by-what-code-depends-on/02-correct-1.ts

<<< ../examples/layer-divide-by-what-code-depends-on/02-correct-2.ts

<<< ../examples/layer-divide-by-what-code-depends-on/02-correct-3.ts

<<< ../examples/layer-divide-by-what-code-depends-on/02-correct-4.ts
