---
title: Assemble in App and Start in Main
titleKo: 조립하는 `app.ts`와 시작하는 `main.ts`
impact: HIGH
impactDescription: 테스트가 포트와 타이머 없이 앱 전체를 올립니다
appliesWhen:
  - "`app.ts`나 `main.ts`를 만들거나 고칠 때"
  - 서버에 타이머, 스크립트, 종료 처리를 더할 때
requiresSelected: layer-create-long-lived-objects-at-the-entry
tags: entry, hono
---

## Assemble in App and Start in Main

**Impact: HIGH (테스트가 포트와 타이머 없이 앱 전체를 올립니다)**

`app.ts`는 앱을 조립해 돌려주는 `createApp`만 내보내고 `main.ts`가 프로세스를 시작합니다.
가져오기만 해도 포트가 열리는 파일은 테스트가 가져오지 못합니다.

### 나누는 기준

| 일 | 자리 |
| --- | --- |
| 공통 middleware, 모듈의 route 연결, `notFound`, `onError` | `app.ts` |
| 바깥 서비스의 클라이언트, 캐시 만들기 | `app.ts`. 타이머도 쓰면 `main.ts`가 만들어 `createApp`에 넘깁니다 |
| DB 연결 만들기 | `main.ts`. 테스트는 자기 DB를 넘깁니다 |
| 포트 열기, 타이머, 종료 신호 | `main.ts` |
| 한 번 실행하고 끝나는 일 | `script`의 파일 하나 |

`createApp`의 인자는 테스트가 바꿔 끼우는 것입니다.
DB는 늘 받고, 나머지는 테스트가 바꾸거나 타이머가 함께 쓸 때 더합니다.
테스트의 환경 값은 바깥 서버가 아니라 가짜 서버의 주소를 가리킵니다.

### 타이머와 스크립트

- 하는 일은 service 하나를 부르는 것입니다. SQL과 판단을 적지 않습니다.
- 시각은 부를 때마다 읽어 `now`로 넘깁니다.
- 타이머는 실패를 잡아 기록합니다. 잡지 않으면 프로세스가 끝납니다.
- 몇 초나 몇 분마다 되풀이하면 `main.ts`의 타이머입니다.
  하루 한 번처럼 시각이 정해진 일은 `script`의 파일로 두고 서버 밖의 예약 도구가 부릅니다.
- 같은 일이 두 번 실행되어도 결과가 같게 만듭니다. 서버를 둘 띄우면 타이머도 둘입니다.
  하루 한 번 보내는 메일처럼 한 번만 해야 하면 날짜가 `unique`인 행을 대기로 넣고, 보낸 뒤 보냈다고 적습니다
  (`service-keep-outside-calls-out-of-transactions`).
- 종료 신호를 받으면 받은 요청을 마치고 끝냅니다. 한도 시간이 지나면 남은 연결이 있어도 끝냅니다.

**Incorrect 1 (앱을 가져오면 포트가 열리고 타이머가 SQL을 직접 실행합니다):**

<<< ../examples/entry-assemble-in-app-and-start-in-main/01-incorrect.ts

**Correct 1 (조립과 시작을 나누고 타이머는 service를 부릅니다):**

<<< ../examples/entry-assemble-in-app-and-start-in-main/02-correct-1.ts

<<< ../examples/entry-assemble-in-app-and-start-in-main/02-correct-2.ts
