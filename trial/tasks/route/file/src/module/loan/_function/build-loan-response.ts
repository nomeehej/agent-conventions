import type {LoanRow} from "@/module/loan/_type/loan-row";
import type {LoanResponse} from "@/module/loan/loan.schema";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 응답 생성
//
// @desc  대출의 행에서 응답에 담는 필드를 옮겨 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildLoanResponse = (loan: LoanRow): LoanResponse => ({
	id: loan.id,
	bookTitle: loan.bookTitle,
	memberName: loan.memberName,
	dueDate: loan.dueDate,
});
