---
title: Place a New File by What It Depends On
titleKo: 의존하는 것을 묻는 순서로 정하는 새 파일의 자리
impact: HIGH
impactDescription: 처음 온 사람도 같은 파일을 같은 자리에 둡니다
appliesWhen:
  - 서버에 함수, 상수, 타입, 스키마 파일을 새로 만들 때
  - 서버 파일을 다른 모듈이나 다른 역할 폴더로 옮길 때
requiresSelected: module-keep-role-folders-inside-a-module
reviewWith: layer-divide-by-what-code-depends-on
tags: module, layer, folders
---

## Place a New File by What It Depends On

**Impact: HIGH (처음 온 사람도 같은 파일을 같은 자리에 둡니다)**

새 파일의 자리는 이름의 느낌이 아니라 그 코드가 무엇에 의존하는지로 정합니다.
층을 먼저 정하고 모듈을 다음에 정합니다.

### 판단 기준

파일이 아니라 함수, 값, 타입 하나를 놓고 위에서부터 묻습니다. 처음 `예`가 나오는 줄이 층입니다.

| 순서 | 질문 | 자리 |
| --- | --- | --- |
| 1 | 앱을 조립하거나 프로세스를 시작하는가 | `app.ts`, `main.ts`, `script` |
| 2 | 표 정의이거나 DB 연결을 만드는가 | `database/table`, `database/create-database.ts` |
| 3 | HTTP 프레임워크의 context, middleware, OpenAPI 계약을 쓰는가 | `<모듈>.route.ts`. 여러 모듈이 쓰면 `http` |
| 4 | 요청이나 응답의 모양인가 | `<모듈>.schema.ts`. 모든 응답이 쓰는 오류 모양은 `http` |
| 5 | ORM이나 표를 값으로 쓰고 실행까지 하는가 | `_query` |
| 6 | ORM이나 표를 값으로 쓰고 실행하지 않는가 | `database/_sql`. 한 query만 쓰면 그 query 안 |
| 7 | `database`를 받거나, 바깥과 말하거나, 난수를 쓰거나, 상태를 가진 객체를 만드는가 | `_service` |
| 8 | 그 밖의 함수인가 | `_function`. 도메인의 말을 지워도 뜻이 남으면 `util` |
| 9 | 값이나 타입인가 | `_constant`, `_type`. 프로젝트 전반이면 `constant`, `type`. 한 파일만 쓰면 그 파일 위쪽 |

한 함수가 두 줄의 일을 하면 자리를 정하기 전에 함수를 나눕니다(`layer-divide-by-what-code-depends-on`).
요청 횟수를 세는 middleware라면 세는 객체를 만드는 함수는 7, 그 객체를 부르는 middleware는 3입니다.
`util`로 올리는 기준은 `typescript/functions-promote-owner-free-functions-to-root-util`을 따릅니다.
바깥은 이 프로세스와 DB를 뺀 나머지입니다. 다른 서버, 파일, 메일, 소켓이 그 예입니다.

### 모듈의 선택

| 층 | 모듈 |
| --- | --- |
| route, schema | 주소가 정합니다(`module-group-files-by-concept-first`) |
| 표에 쓰거나 행을 잠그는 query | 그 표의 주인. 주인은 `database-write-tables-from-the-owner-module`이 정합니다 |
| 읽는 query | `from`에 적은 표의 주인. 조인한 표는 세지 않습니다. 표가 없으면(`select 1`) 부르는 service의 모듈 |
| 상태를 바꾸는 service | 바꾸는 표의 주인. 둘 이상이면 사용자가 바꾸려고 한 것, 사람이 부르지 않으면 맨 먼저 바꾸는 표 |
| 그 밖의 service, function, 상수, 타입 | 아래 표를 봅니다 |

| 이름에 든 개념 | 모듈 |
| --- | --- |
| 모듈인 개념이 있음(`formatOrdersCsv`) | 그 모듈. 둘 이상이면 앞에 나온 개념입니다. `sendOrderMail`과 `OrderWithUser`는 `order`입니다 |
| 없고 한 모듈만 씀(`validatePassword`, `image_type_list`) | 쓰는 모듈 |
| 없고 여러 모듈이 부름(`logError`, `createRateLimiter`) | 그 기능의 이름. `log`, `rate-limit`입니다 |

### 유의 사항

- 두 모듈이 함께 쓰는 파일도 한 모듈에 둡니다. 부르는 곳이 늘어도 옮기지 않습니다.

**Correct (만들 파일마다 처음 걸리는 질문과 모듈을 적으면 자리가 하나로 정해집니다):**

<<< ../examples/module-place-files-by-what-they-depend-on/01-correct.txt
