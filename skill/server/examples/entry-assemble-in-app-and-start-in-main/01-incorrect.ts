// src/app.ts
const database = createDatabase(env_database_url);

export const app = createApiRouter();

app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));

// [!code error]
setInterval(async () => {
	await database.delete(sessionTable).where(lt(sessionTable.lastSeenAt, dayjs().subtract(session_idle_days, "day").toDate()));
}, session_sweep_interval_ms);

// [!code error]
serve({fetch: app.fetch, port: env_port});
