import {PGlite} from "@electric-sql/pglite";
import {drizzle} from "drizzle-orm/pglite";
import {migrate} from "drizzle-orm/pglite/migrator";
import {onTestFinished} from "vitest";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트 DB
//
// @desc  테스트 DB에 데이터를 넣는 함수의 인자에 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type TestDatabase = Awaited<ReturnType<typeof createTestDatabase>>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트 DB 생성
//
// @desc  표를 적용한 빈 DB를 테스트마다 새로 생성하며, 테스트가 끝난 뒤에 닫습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createTestDatabase = async () => {
	const client = await PGlite.create({loadDataDir: migratedData});
	onTestFinished(async (_context) => {
		await client.close();
	});

	return drizzle(client);
};

const templateClient = new PGlite();
const migratedData = await migrate(drizzle(templateClient), {migrationsFolder: "drizzle"})
	.then((_result) => templateClient.dumpDataDir("none"))
	.finally(() => templateClient.close());
