// src/database/database.ts
import type {PgDatabase, PgQueryResultHKT} from "drizzle-orm/pg-core";

// 연결과 트랜잭션을 모두 받는 타입
export type Database = PgDatabase<PgQueryResultHKT>;

// 트랜잭션만 받는 타입. 연결을 넘기면 컴파일이 멈춤
// [!code ++]
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
