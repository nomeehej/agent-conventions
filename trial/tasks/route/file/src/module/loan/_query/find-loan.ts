import {eq} from "drizzle-orm";

import {bookTable} from "@/database/table/book.table";
import {loanTable} from "@/database/table/loan.table";
import {memberTable} from "@/database/table/member.table";

import type {Database} from "@/database/database";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 하나의 행 조회
//
// @desc  대출을 책 제목, 회원 이름과 함께 조회하며, 없는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findLoan = async (database: Database, id: string) => {
	const loans = await database
		.select({id: loanTable.id, bookTitle: bookTable.title, memberName: memberTable.name, dueDate: loanTable.dueDate})
		.from(loanTable)
		.innerJoin(bookTable, eq(bookTable.id, loanTable.bookId))
		.innerJoin(memberTable, eq(memberTable.id, loanTable.memberId))
		.where(eq(loanTable.id, id));

	return loans.at(0);
};
