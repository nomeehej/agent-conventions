import type {z} from "@hono/zod-openapi";
import type {loanSchema} from "@/module/loan/loan.schema";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 응답 생성
//
// @desc  대출의 행에서 응답에 담는 필드를 옮겨 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildLoanResponse = (loan: z.infer<typeof loanSchema>): z.infer<typeof loanSchema> => ({
	id: loan.id,
	bookTitle: loan.bookTitle,
	memberName: loan.memberName,
	dueDate: loan.dueDate,
});
