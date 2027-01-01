import {z} from "@hono/zod-openapi";

const loan_id_max_length = 40;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 주소의 입력
//
// @desc  대출 하나를 가리키는 주소에 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const loanParamSchema = z.object({
	id: z.string().min(1).max(loan_id_max_length).openapi({description: "대출의 ID", example: "loan_01"}),
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 응답
//
// @desc  대출 하나를 읽는 주소의 응답입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const loanSchema = z.object({
	id: z.string().openapi({description: "대출의 ID", example: "loan_01"}),
	bookTitle: z.string().openapi({description: "빌린 책의 제목", example: "바다의 지도"}),
	memberName: z.string().openapi({description: "빌린 회원의 이름", example: "한서윤"}),
	dueDate: z.string().openapi({description: "반납일 [format: yyyy-mm-dd]", example: "2026-03-14"}),
});
