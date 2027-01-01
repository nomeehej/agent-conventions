import {date, pgTable, text} from "drizzle-orm/pg-core";

import {bookTable} from "@/database/table/book.table";
import {memberTable} from "@/database/table/member.table";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 표
//
// due_date     반납일입니다.
// returned_at  반납한 날짜입니다. 반납하기 전에는 비어 있습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const loanTable = pgTable("loan", {
	id: text("id").primaryKey(),
	bookId: text("book_id")
		.notNull()
		.references(() => bookTable.id),
	memberId: text("member_id")
		.notNull()
		.references(() => memberTable.id),
	dueDate: date("due_date").notNull(),
	returnedAt: date("returned_at"),
});
