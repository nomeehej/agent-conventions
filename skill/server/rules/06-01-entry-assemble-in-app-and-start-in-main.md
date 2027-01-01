---
layer: full
readWhen: 타이머, 스크립트, 종료 처리를 바꿀 때
checkedBy: `check.ts --rule 6.1`(`app.ts`의 내보내기, 시작하는 호출의 위치, 타이머의 SQL과 실패)
---

# 조립하는 `app.ts`와 시작하는 `main.ts`

`app.ts`는 `createApp`만 내보내고 DB 연결, 포트, 타이머, 종료 신호는 `main.ts`, 한 번 도는 일은 `script`에 둡니다.
타이머와 스크립트는 `now`를 넘겨 service 하나만 부르고, 타이머는 실패를 잡아 기록하며, 두 번 실행해도 결과가 같게
합니다.

가져오기만 해도 포트가 열리는 파일은 테스트가 가져오지 못합니다.

## 나누는 기준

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

## 타이머와 스크립트

- 하는 일은 service 하나를 부르는 것입니다. SQL과 판단을 적지 않습니다.
- 시각은 부를 때마다 읽어 `now`로 넘깁니다.
- 타이머는 실패를 잡아 기록합니다. 잡지 않으면 프로세스가 끝납니다.
- 몇 초나 몇 분마다 되풀이하면 `main.ts`의 타이머입니다.
  하루 한 번처럼 시각이 정해진 일은 `script`의 파일로 두고 서버 밖의 예약 도구가 부릅니다.
- 같은 일이 두 번 실행되어도 결과가 같게 만듭니다. 서버를 둘 띄우면 타이머도 둘입니다.
  하루 한 번 보내는 메일처럼 한 번만 해야 하면 날짜가 `unique`인 행을 대기로 넣고, 보낸 뒤 보냈다고 적습니다
  (4.4).
- 종료 신호를 받으면 받은 요청을 마치고 끝냅니다. 한도 시간이 지나면 남은 연결이 있어도 끝냅니다.

**Incorrect 1 (앱을 가져오면 포트가 열리고 타이머가 SQL을 직접 실행합니다):**

```ts
// src/app.ts
const database = createDatabase(env_database_url);

export const app = createApiRouter();

app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));

setInterval(async () => {
	await database.delete(sessionTable).where(lt(sessionTable.lastSeenAt, dayjs().subtract(session_idle_days, "day").toDate()));
}, session_sweep_interval_ms);

serve({fetch: app.fetch, port: env_port});
```

**Correct 1 (조립과 시작을 나누고 타이머는 service를 부릅니다):**

```ts
// src/app.ts
import {HTTPException} from "hono/http-exception";
import {routePath} from "hono/route";

import {env_mail_url} from "@/config/env";
import {http_status} from "@/constant/http-status";
import {buildApiError} from "@/http/build-api-error";
import {createApiRouter} from "@/http/create-api-router";
import {readSession} from "@/http/read-session";
import {createCouponRoute} from "@/module/coupon/coupon.route";
import {logError} from "@/module/log/_service/log-error";
import {createMailSender} from "@/module/mail/_service/create-mail-sender";
import {createOrderRoute} from "@/module/order/order.route";
import {createSessionRoute} from "@/module/session/session.route";

import type {Database} from "@/database/database";

export const createApp = (database: Database) => {
	const app = createApiRouter();
	const mailSender = createMailSender(env_mail_url);

	app.use(readSession(database));
	app.route("/", createSessionRoute(database));
	app.route("/", createOrderRoute(database, mailSender));
	app.route("/", createCouponRoute(database));

	app.notFound((context) => context.json(buildApiError("no_address"), http_status.not_found));
	app.onError((error, context) => {
		if (error instanceof HTTPException && error.status < http_status.internal_server_error) {
			return context.json(buildApiError("invalid_request"), error.status);
		}

		logError({place: `${context.req.method} ${routePath(context, -1)}`, error});

		return context.json(buildApiError("server_error"), http_status.internal_server_error);
	});

	return app;
};
```

```ts
// src/main.ts
import {serve} from "@hono/node-server";
import dayjs from "dayjs";

import {createApp} from "@/app";
import {env_database_url, env_port} from "@/config/env";
import {createDatabase} from "@/database/create-database";
import {logError} from "@/module/log/_service/log-error";
import {expireIdleSessions} from "@/module/session/_service/expire-idle-sessions";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 서버 실행의 상수
//
// shutdown_limit_ms  종료 신호가 전달된 후 처리 중인 요청을 기다리는 최대 시간입니다. 초과하는 경우, 연결이 남아 있어도 종료합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const session_sweep_interval_ms = 600_000;
const shutdown_limit_ms = 10_000;

const database = createDatabase(env_database_url);
const server = serve({fetch: createApp(database).fetch, port: env_port});

const sweep = setInterval(() => {
	expireIdleSessions(database, {now: dayjs().toDate()}).catch((error: unknown) => logError({place: "session-sweep", error}));
}, session_sweep_interval_ms);

process.once("SIGTERM", () => {
	clearInterval(sweep);
	server.close(() => process.exit(0));
	setTimeout(() => process.exit(1), shutdown_limit_ms).unref();
});
```
