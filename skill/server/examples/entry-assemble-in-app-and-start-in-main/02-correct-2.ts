// src/main.ts
import {serve} from "@hono/node-server";
import dayjs from "dayjs";

import {createApp} from "@/app";
import {env_database_url, env_port} from "@/config/env";
import {createDatabase} from "@/database/create-database";
import {logError} from "@/module/log/_service/log-error";
import {expireIdleSessions} from "@/module/session/_service/expire-idle-sessions";

const session_sweep_interval_ms = 600_000;
const shutdown_limit_ms = 10_000;

const database = createDatabase(env_database_url);
const server = serve({fetch: createApp(database).fetch, port: env_port});

// [!code ++]
const sweep = setInterval(() => {
	expireIdleSessions(database, {now: dayjs().toDate()}).catch((error: unknown) => logError({place: "session-sweep", error}));
}, session_sweep_interval_ms);

process.once("SIGTERM", () => {
	clearInterval(sweep);
	// 받은 요청을 마치면 끝냅니다. 오래 열린 연결이 남으면 한도가 지나 끝냅니다.
	server.close(() => process.exit(0));
	setTimeout(() => process.exit(1), shutdown_limit_ms).unref();
});
