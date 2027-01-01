import {findLoan} from "@/module/loan/_query/find-loan";

import type {Database} from "@/database/database";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 조회
//
// @desc  대출 하나를 읽어 반환하며, 대출이 없는 경우 거절합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readLoan = async (database: Database, id: string) => {
	const loan = await findLoan(database, id);
	if (loan === undefined) return {status: "no_loan"} as const;

	return {status: "found", loan} as const;
};
