// src/module/stock/_query/load-stocks.ts
export const loadStocks = (database: Database, params: {sort: string}) =>
	// [!code error]
	database.select().from(stockTable).orderBy(sql.raw(params.sort));
