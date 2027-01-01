import {answerRefusal} from "@/http/answer-refusal";
import {buildErrorContent} from "@/http/build-error-content";
import {createApiRoute} from "@/http/create-api-route";
import {createApiRouter} from "@/http/create-api-router";
import {http_status} from "@/http/_constant/http-status";
import {buildLoanResponse} from "@/module/loan/_function/build-loan-response";
import {readLoan} from "@/module/loan/_service/read-loan";
import {loanParamSchema, loanSchema} from "@/module/loan/loan.schema";

import type {Database} from "@/database/database";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 API의 route
//
// @desc  대출의 주소를 연결한 router를 생성합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createLoanRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "get",
			path: "/loans/{id}",
			access: "librarian",
			tags: ["loan"],
			summary: "대출 조회",
			description: "대출 하나를 책 제목, 회원 이름과 함께 조회합니다.",
			request: {params: loanParamSchema},
			responses: {
				[http_status.ok]: {description: "대출", content: {"application/json": {schema: loanSchema}}},
				[http_status.not_found]: {description: "대출 없음", content: buildErrorContent(["no_loan"])},
			},
		}),
		async (context) => {
			const result = await readLoan(database, context.req.valid("param").id);
			if (result.status !== "found") return answerRefusal(context, result);

			return context.json(buildLoanResponse(result.loan), http_status.ok);
		},
	);
