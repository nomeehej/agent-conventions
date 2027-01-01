---
layer: full
readWhen: 시각이나 난수가 결과를 바꿀 때
---

# 결과에 영향을 주는 시각, 난수, 실행 환경의 고정

결과에 영향을 주는 시각, 난수, 타임존, 로케일은 입력으로 고정하고 끝나면 복구합니다.
제품이 기다리는 시간은 가짜 타이머로 진행합니다.

날짜 경계는 오프셋이 있는 기준 시각과 표시 타임존을 함께 정하고 모듈이 처음 값을 읽기 전에 적용합니다.
모듈 최상위가 시각을 읽으면 `vi.hoisted`나 setup 파일에서 그 모듈을 가져오기 전에 적용합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"Vitest에서<br>실행하는가?"} -- 예 --> q4{"타이머를<br>진행하는가?"} -- 예 --> r5("가짜 타이머로<br>진행 후 복구")
	q4 -- 아니요 --> r1("Date만 대체하고<br>종료 후 복구")
	q1 -- 아니요 --> q2{"브라우저 타이머를<br>진행하는가?"} -- 예 --> r2("clock.install 뒤<br>runFor로 진행")
	q2 -- 아니요 --> r3("setFixedTime으로<br>날짜만 고정")
```

| 실행 위치 | 처리 |
| --- | --- |
| Vitest의 현재 날짜 | `Date`만 필요하면 `Date`를 대체하고 종료 후 복구합니다 |
| Vitest의 타이머 | `vi.useFakeTimers()`로 진행하고 종료 후 `vi.useRealTimers()`로 복구합니다 |
| 난수, 생성 ID | 결과에 드러나는 값만 `vi.spyOn`으로 고정하고 종료 후 복구합니다. 드러나지 않으면 그대로 둡니다 |
| 브라우저 날짜 | `page.clock.setFixedTime`으로 고정합니다. 타이머는 그대로 흐릅니다 |
| 브라우저 타이머 | `page.clock.install` 뒤 `runFor`, `fastForward`로 진행합니다 |
| Node에서 만드는 브라우저 테스트 응답 | 같은 기준 시각을 생성기에 전달합니다. 브라우저 clock이 Node의 `Date`를 바꾸지는 않습니다 |
| 로케일, 타임존, 뷰포트 | 계약에 영향을 줄 때 러너 설정(Playwright의 `locale`, `timezoneId`)으로 명시합니다 |

타이머 동작 자체를 검증할 때만 시간을 수동으로 진행합니다.
공유 프로세스의 타임존이나 전역 난수 상태를 병렬 테스트가 서로 바꾸지 않게 합니다.

## 기다리는 시간

제품이 기다리는 시간을 테스트가 그대로 기다리지 않습니다.

| 확인할 내용 | 방법 |
| --- | --- |
| 시간이 지난 뒤의 동작 | 가짜 타이머를 그 시간만큼 진행합니다 |
| 실제로 띄운 프로세스가 기다린 뒤의 동작 | 가짜 타이머가 닿지 않으므로 인자나 설정으로 짧은 시간을 넘깁니다 |
| 시간을 계산하는 규칙(재시도 횟수에 따른 간격 등) | 계산하는 함수의 unit 테스트로 봅니다 |

화면의 상태를 기다리는 방법은 5.2가 정합니다.
고정된 시간의 상수를 그대로 다시 적는 사례는 쓰지 않습니다(2.4).
그 시간은 가짜 타이머로 진행한 사례가 확인합니다.

참고: [Playwright 문서: clock으로 시간 고정과 진행](https://playwright.dev/docs/clock),
[Vitest 문서: 날짜 mock과 복구](https://vitest.dev/guide/mocking/dates),
[Martin Fowler: 비결정적 테스트 없애기, 시계 감싸기](https://martinfowler.com/articles/nonDeterminism.html).

**Incorrect 1 (실행하는 날의 날짜를 입력과 기대값에서 함께 읽습니다):**

```ts
// src/util/date/normalize-date-range.test.ts
import dayjs from "dayjs";
import { expect, test } from "vitest";

import { normalizeDateRange } from "@/util/date/normalize-date-range";

test("빈 기간의 종료일은 오늘입니다", () => {
	const range = normalizeDateRange({ startDate: "", endDate: "" });

	expect(range.endDate).toBe(dayjs().format("YYYY-MM-DD"));
});
```

**Correct 1 (Date만 고정하고 종료 시 원래 시간으로 복구합니다):**

```ts
// src/util/date/normalize-date-range.test.ts
import dayjs from "dayjs";
import { afterEach, expect, test, vi } from "vitest";

import { normalizeDateRange } from "@/util/date/normalize-date-range";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트의 시각 초기화
//
// @constraint  Node의 시간대는 러너를 시작하기 전에 TZ=Asia/Seoul로 지정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
afterEach(() => {
	vi.useRealTimers();
});

test("빈 기간의 종료일은 오늘입니다", () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(dayjs("2026-03-01T12:00:00+09:00").toDate());

	const range = normalizeDateRange({ startDate: "", endDate: "" });

	expect(range.endDate).toBe("2026-03-01");
});
```

**Incorrect 2 (재시도 간격이 지나기를 실제 시간으로 기다립니다):**

```ts
// src/util/request/retry-request.test.ts
import { expect, test, vi } from "vitest";

import { retryRequest } from "@/util/request/retry-request";

test("첫 요청이 실패하면 3초 뒤에 다시 요청합니다", async () => {
	const request = vi.fn().mockRejectedValueOnce(new Error("연결 실패")).mockResolvedValue("주문 목록");

	const response = retryRequest(request);
	await new Promise((resolve) => setTimeout(resolve, 3100));

	expect(request).toHaveBeenCalledTimes(2);
	expect(await response).toBe("주문 목록");
});
```

**Correct 2 (가짜 타이머를 재시도 간격만큼 진행합니다):**

```ts
// src/util/request/retry-request.test.ts
import { afterEach, expect, test, vi } from "vitest";

import { retryRequest } from "@/util/request/retry-request";

afterEach(() => {
	vi.useRealTimers();
});

test("첫 요청이 실패하면 3초 뒤에 다시 요청합니다", async () => {
	vi.useFakeTimers();
	const request = vi.fn().mockRejectedValueOnce(new Error("연결 실패")).mockResolvedValue("주문 목록");

	const response = retryRequest(request);
	await vi.advanceTimersByTimeAsync(2999);
	expect(request).toHaveBeenCalledTimes(1);
	await vi.advanceTimersByTimeAsync(1);

	expect(request).toHaveBeenCalledTimes(2);
	expect(await response).toBe("주문 목록");
});
```
