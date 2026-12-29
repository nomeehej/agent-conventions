import dayjs from "dayjs";

const date_input_format = "YYYY-MM-DD";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 입력된 날짜의 확인
//
// @desc     달력에 있는 날짜인지 확인하며, 없는 날짜이거나 형식이 다른 경우 undefined를 반환합니다.
// @example  ("2026-11-10") → "2026-11-10"
// @example  ("2026-02-30") → undefined
// @example  ("2026-2-3") → undefined
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseEntryDateText = (dateText: string): string | undefined => dayjs(dateText).format(date_input_format) === dateText ? dateText : undefined;
