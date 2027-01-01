import dayjs from "dayjs";
import {clamp} from "es-toolkit";

import type {Loan} from "@/type/loan";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 연체 일수 계산의 입력
//
// today  오늘 날짜입니다. [format: yyyy-mm-dd]
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface CalculateOverdueDaysParams {
	dueDate: Loan["dueDate"];
	today: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 연체 일수 계산
//
// @desc        반납일의 다음 날부터 오늘까지의 일수를 반환하며, 반납일이 지나지 않은 경우 0을 반환합니다.
// @constraint  반납한 대출은 전달하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const calculateOverdueDays = (params: CalculateOverdueDaysParams): number =>
	clamp(dayjs(params.today).diff(dayjs(params.dueDate), "day"), 0, Number.POSITIVE_INFINITY);
