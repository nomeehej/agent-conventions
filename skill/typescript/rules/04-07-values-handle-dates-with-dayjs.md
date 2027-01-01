---
layer: brief
checkedBy: `check.ts --rule 4.7`(글과 밀리초를 넘긴 `new Date`, `getTime` 비교, `toLocaleDateString`, `moment`, 글 형식. 이름 인자와 오프셋까지 적은 시각은 제외)
---

# `dayjs`를 사용한 날짜 처리

날짜는 `dayjs`로 다루고 `new Date(text)`, `toLocaleDateString`, `moment`는 쓰지 않으며 형식은 상수로 둡니다.
서버가 확정한 문자열은 그대로 보이며, 입력 검증, 타임존, 월 계산은 원문의 표를 따릅니다.

```ts
const dueDate = dayjs(order.orderedAt).add(1, "day");
```

계산 단위, 입력 형식, 표시 타임존을 계약에 맞게 구분합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"서버가 표시 형식까지<br>확정했는가?"} -- 아니요 --> q2{"값을 더하거나<br>빼는가?"} -- 아니요 --> q3{"유효성을<br>보는가?"} -- 예 --> r3("유효성 검사")
	q1 -- 예 --> r1("계약대로 문자열 표시")
	q2 -- 예 --> r2("경과 시간과 달력<br>단위를 구분해 add")
	q3 -- 아니요 --> r4("format, isBefore 로<br>표시, 비교")
```

| 작업 | 기준 |
| --- | --- |
| 파싱, 유효성 검사 | `new Date(text)` 대신 `dayjs(text)`와 입력 형식에 맞는 검증을 사용합니다 |
| 경과 시간, 달력 날짜 계산 | `add`, `subtract`의 단위를 구분합니다. 정확히 24시간과 현지 다음 날은 서머타임 경계에서 다를 수 있습니다 |
| 밀리초, 월 계산 교체 | 밀리초 연산을 `add(..., "day")`로 일괄 치환하지 않습니다. 월 계산은 월말 처리 계약을 확인합니다 |
| 표시, 비교 | 수동 문자열 조합, `toLocaleDateString` 대신 `format`, `getTime` 비교 대신 `isBefore`, `isAfter`, `isSame`을 씁니다 |

## 입력, 표시 계약

| 입력, 표시 계약 | 처리 |
| --- | --- |
| ISO 8601 형식(`YYYY-MM-DD`) 하나로 고정 | 파싱 후 같은 형식으로 되돌려 원문과 비교합니다. `2026-02-30`처럼 보정되는 날짜도 거릅니다 |
| ISO가 아닌 형식(`MM/DD/YYYY`), 여러 입력 형식 | `CustomParseFormat`을 초기화하고 `dayjs(value, input_format, true).isValid()`로 검사합니다 |
| 시각과 오프셋이 포함된 문자열 | 날짜만 되돌리는 비교를 적용하지 않습니다 |
| UTC, 특정 지역 시간 | `utc`, `timezone` 플러그인을 초기화합니다. 기본 `dayjs(value)`는 실행 환경의 로컬 타임존을 사용합니다 |
| 타임존 기본값, 날짜 계산 | `dayjs.tz.setDefault()`는 일반 `dayjs(value)`를 바꾸지 않습니다. 서머타임 전후 현지 시각과 오프셋을 실제로 확인합니다 |
| 서버가 표시 타임존, 형식까지 확정한 문자열 | 그대로 표시할 때는 파싱하지 않습니다. 문자열 자르기가 표시 규칙이면 유지합니다 |
| UTC 시각을 사용자 타임존으로 표시 | 먼저 타임존을 변환합니다 |

## 형식 문자열

형식 문자열은 상수로 선언합니다.
입력 형식과 화면 표시 형식은 별도 상수로 둡니다.
배치는 2.1을 따릅니다.

참고: [Moment.js 문서: 프로젝트 상태(레거시)](https://momentjs.com/docs/#/-project-status/),
[Day.js 문서: CustomParseFormat(엄격 파싱)](https://day.js.org/docs/en/plugin/custom-parse-format),
[MDN: Date.parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).

**Incorrect 1 (정해진 경과 시간을 밀리초로 더하고 자릿수를 손으로 채웁니다):**

```ts
const expiresAt = new Date(issuedAt.getTime() + token_expiry_hours * 60 * 60 * 1000);
const expiresLabel = `${expiresAt.getFullYear()}.${padDatePart(expiresAt.getMonth() + 1)}`;
```

**Correct 1 (더하기와 형식은 `dayjs`, 형식 문자열은 상수로 둡니다):**

```ts
import dayjs from "dayjs";

const date_expiry_month_format = "YYYY.MM";

const expiresAt = dayjs(issuedAt).add(token_expiry_hours, "hour");
const expiresLabel = expiresAt.format(date_expiry_month_format);
```

**Incorrect 2 (형식만 보고 없는 날짜를 통과시킵니다):**

```ts
const isValidDateText = /^\d{4}-\d{2}-\d{2}$/.test(dateText);
```

**Correct 2 (라운드트립으로 없는 날짜를 거릅니다):**

```ts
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
```

**Correct (서버가 표시 형식까지 확정한 문자열은 필요한 부분만 자릅니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 응답 시각의 표시
//
// response_date_time_minute_length  응답 시각에서 화면에 표시되는 연도부터 분까지의 글자 수입니다.
//
// @constraint  responseDateTime은 표시 타임존이 적용된 문자열로 전달되므로, 시각을 변환하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const response_date_time_minute_length = "YYYY-MM-DDTHH:mm".length;
const compactDateTime = responseDateTime.slice(0, response_date_time_minute_length).replace("T", " ");
```
