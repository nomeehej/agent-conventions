import type {bookTable} from "@/database/table/book.table";
import type {loanTable} from "@/database/table/loan.table";
import type {memberTable} from "@/database/table/member.table";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출의 행
//
// dueDate  반납일입니다. [format: yyyy-mm-dd]
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface LoanRow {
	id: (typeof loanTable.$inferSelect)["id"];
	bookTitle: (typeof bookTable.$inferSelect)["title"];
	memberName: (typeof memberTable.$inferSelect)["name"];
	dueDate: (typeof loanTable.$inferSelect)["dueDate"];
}
