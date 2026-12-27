---
title: Run the Owned Database for Real
titleKo: 서비스 전용 DB의 실제 엔진 실행과 테스트별 격리
impact: HIGH
impactDescription: 쿼리, 제약, migration이 테스트에서 실제로 실행되고 테스트가 서로의 데이터에 기대지 않습니다
appliesWhen:
  - 서버 테스트의 DB 준비, migration, 초기화를 추가하거나 바꿀 때
  - 서버 테스트에서 DB 조회 함수나 외부 서비스를 대체할 때
reviewWith: data-isolate-and-restore-test-state, vitest-mock-dependencies-without-replacing-the-subject
tags: testing, server, http
---

## Run the Owned Database for Real

**Impact: HIGH (쿼리, 제약, migration이 테스트에서 실제로 실행되고 테스트가 서로의 데이터에 기대지 않습니다)**

서비스가 혼자 쓰는 DB는 대체하지 않고 실제 엔진으로 올립니다.
다른 서비스와 남의 API만 가짜 서버나 자기 래퍼로 대체합니다.

### 판단 기준

| 의존 | 테스트에서 |
| --- | --- |
| 서비스가 혼자 쓰는 DB | 실제 엔진. 테스트마다 새 DB나 되돌린 상태 |
| 다른 팀이나 회사의 서비스 | 가짜 서버나 자기 래퍼의 대역. 답을 정하지 않은 요청은 실패 |
| 시간 | 날짜만 고정(`data-control-time-randomness-and-environment`) |

### 엔진 선택

| 상황 | 엔진 |
| --- | --- |
| 제품의 DB를 프로세스 안에서 실행할 수 있음(SQLite, Postgres의 PGlite) | 프로세스 안에서 도는 엔진 |
| 여러 연결의 잠금처럼 그 엔진이 다루지 못하는 동작 | 그 테스트만 서버 엔진. 프로젝트 계약에 적습니다(`scope-record-boundaries-in-the-project-contract`) |
| 제품의 DB를 프로세스 안에서 실행할 수 없음 | 서버 엔진 |

앱을 프로세스 안에서 조립하면 DB가 서버 엔진이어도 integration입니다.

### 새 DB 준비

migration은 실행마다 한 번 합니다.
테스트마다 migration을 마친 결과에서 새 DB를 받습니다.
DB를 여는 fixture가 테스트 뒤에 닫는 일도 맡습니다(`data-isolate-and-restore-test-state`).
새 DB를 받는 방법은 위에서 정한 엔진에 따라 다릅니다.

| 엔진 | 새 DB를 받는 방법 |
| --- | --- |
| 프로세스 안에서 도는 엔진 | migration을 마친 상태를 떠 두었다가 테스트마다 엽니다 |
| 서버 엔진 | 틀이 되는 DB를 복제하거나 트랜잭션을 되돌립니다 |

참고: [Vladimir Khorikov: 프로세스 밖의 의존 가운데 mock으로 바꿀
것](https://enterprisecraftsmanship.com/posts/when-to-mock/),
[PGlite 문서: dumpDataDir와 loadDataDir](https://pglite.dev/docs/api).

**Incorrect 1 (조회 함수를 `vi.mock`으로 바꿔서 쿼리가 실행되지 않습니다):**

<<< ../examples/server-run-the-owned-database-for-real/01-incorrect.test.ts

**Correct 1 (실제 DB에 사례가 쓰는 주문을 넣고 조회합니다):**

<<< ../examples/server-run-the-owned-database-for-real/02-correct.test.ts
