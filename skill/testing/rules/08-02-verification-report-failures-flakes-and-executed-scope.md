---
layer: full
readWhen: 실패, skip, 커버리지를 다루거나 보고할 때
---

# 실행 범위와 실패, 재시도, 미실행 상태의 구분 보고

결과는 최초 통과, 재시도 통과, 실패, 미실행을 구분하고, 실패를 없애려 테스트를 지우거나 건너뛰거나 단언을 약하게 하지
않습니다.
요구사항이 어긋나거나 불확실하면 고치지 않고 멈춰 보고합니다.

실행한 명령, 범위와 환경을 함께 적습니다.
재시도와 timeout을 늘렸을 뿐이면 불안정한 원인을 해결했다고 보고하지 않습니다.

| 결과 | 처리 |
| --- | --- |
| `skip`, `fixme`, 알려진 실패 | 이유와 추적 대상을 남기고 통과 수에 섞지 않습니다 |
| 실행 조건이 없으면 건너뛰는 테스트(Docker 이미지, 외부 도구) | 로컬에서만 건너뜁니다. CI에서는 조건이 없으면 실패합니다. 건너뛴 채로 통과하면 그 테스트가 한 번도 실행되지 않은 것을 알 수 없습니다 |
| 결과서 생성 | 이번 실행의 결과만 사용하고 러너나 준비 단계의 실패 종료 코드를 보존합니다 |
| 커버리지 | 측정한 소스와 제외 범위, 수집기와 소스맵을 기록합니다 |

커버리지 비율은 검증이 충분하다는 근거가 아닙니다.
서로 다른 결과의 비율을 더하거나 평균 내지 않습니다.
고정된 전역 비율보다 변경한 계약과 중요한 분기의 누락을 먼저 확인합니다.
테스트를 바꾸면 그 범위와 프로젝트 필수 검사를 실행하고 미실행은 미실행으로 적습니다.

## 실패한 테스트

실패를 없애려고 테스트를 지우거나 건너뛰거나 단언을 약하게 하지 않습니다.
접근성 위반의 예외처럼 다른 규칙이 조건을 정한 예외는 그 규칙을 따릅니다.
기대값을 먼저 요구사항과 대조합니다.

| 대조한 결과 | 처리 |
| --- | --- |
| 기대값이 요구사항과 같음 | 실패의 원인이 있는 코드나 테스트의 준비를 고칩니다. 기대값은 그대로 둡니다 |
| 요구사항이 바뀌어 기대값이 낡음 | 바뀐 요구사항대로 기대값을 고칩니다 |
| 요구사항 문서와 이번 요청이 서로 어긋남 | 코드와 테스트를 고치지 않고 멈춰 보고합니다 |
| 요구사항을 확인할 수 없음 | 코드와 테스트를 고치지 않고 멈춰 보고합니다 |

참고: [Playwright 문서: 재시도와 flaky 분류](https://playwright.dev/docs/test-retries#retries),
[Vitest 문서: test.skipIf](https://vitest.dev/api/test#test-skipif),
[Martin Fowler: 테스트 커버리지](https://martinfowler.com/bliki/TestCoverage.html),
[Martin Fowler: 비결정적 테스트와 격리](https://martinfowler.com/articles/nonDeterminism.html).

**Incorrect 1 (재시도 통과와 미실행을 포함해 전체 성공으로 적습니다):**

```text
전체 12개 성공
커버리지 90%
완료
```

**Correct 1 (실행 상태와 검증 범위를 구분해 남깁니다):**

```text
실행: npm run test:integration
환경: Chromium, API mock
결과: 최초 통과 9, 재시도 통과 1, 실패 1, skip 1
보류: skip의 이슈와 재시도 통과의 원인 추적
커버리지: 이번 실행에서 미측정
범위: 브라우저 통합만 실행, 실제 서버 연동은 미실행
결과서: 이번 실행의 결과 파일로 생성, 실패 종료 코드 유지
```

**Incorrect 2 (코드의 결과에 맞춰 기대값을 바꾸고 통과로 보고합니다):**

```text
format-quantity.test.ts에서 1개 실패
조치: 기대값을 '0.0'으로 바꿔 통과
```

**Correct 2 (요구사항과 어긋난 곳을 적고 고치기 전에 확인을 받습니다):**

```text
format-quantity.test.ts에서 1개 실패, 고치지 않고 멈춤
기대값        '0.00', 요구사항 문서의 수량 표시와 같음
코드의 결과   '0.0', 이번 요청으로 바꾼 자릿수
확인할 것     요구사항 문서와 이번 요청 가운데 어느 쪽이 맞는지
```

**Incorrect 3 (Docker가 없으면 CI에서도 건너뛰고 통과로 끝납니다):**

```ts
// src/module/coupon/_service/redeem-coupon.integration.test.ts
import dayjs from "dayjs";
import { expect, onTestFinished, test } from "vitest";

import { saveTestCoupon } from "@test/_fixture/save-test-coupon";
import { Given, Then, When } from "@test/_fixture/scenario";
import { hasDocker, startPostgres } from "@test/_fixture/start-postgres";

import { redeemCoupon } from "@/module/coupon/_service/redeem-coupon";

test.skipIf(!hasDocker)("같은 쿠폰을 동시에 두 번 쓰면 하나만 성공합니다", async () => {
	Given("실제 DB 서버에 쿠폰 WELCOME을 저장했습니다");
	const server = await startPostgres();
	onTestFinished(server.stop);
	await saveTestCoupon(server.database, "WELCOME");

	When("같은 쿠폰을 동시에 두 번 씁니다");
	const params = { code: "WELCOME", total: 20_000, now: dayjs("2026-06-01T00:00:00Z").toDate() };
	const results = await Promise.all([redeemCoupon(server.database, params), redeemCoupon(server.database, params)]);

	Then("하나만 성공합니다");
	expect(results.map((result) => result.status).toSorted()).toStrictEqual(["already_redeemed", "redeemed"]);
});
```

**Correct 3 (로컬에서만 건너뛰고 CI에서는 실행해 실패를 드러냅니다):**

```ts
// src/module/coupon/_service/redeem-coupon.integration.test.ts
import dayjs from "dayjs";
import { expect, onTestFinished, test } from "vitest";

import { saveTestCoupon } from "@test/_fixture/save-test-coupon";
import { Given, Then, When } from "@test/_fixture/scenario";
import { hasDocker, startPostgres } from "@test/_fixture/start-postgres";

import { redeemCoupon } from "@/module/coupon/_service/redeem-coupon";

test.skipIf(!hasDocker && process.env.CI === undefined)("같은 쿠폰을 동시에 두 번 쓰면 하나만 성공합니다", async () => {
	Given("실제 DB 서버에 쿠폰 WELCOME을 저장했습니다");
	const server = await startPostgres();
	onTestFinished(server.stop);
	await saveTestCoupon(server.database, "WELCOME");

	When("같은 쿠폰을 동시에 두 번 씁니다");
	const params = { code: "WELCOME", total: 20_000, now: dayjs("2026-06-01T00:00:00Z").toDate() };
	const results = await Promise.all([redeemCoupon(server.database, params), redeemCoupon(server.database, params)]);

	Then("하나만 성공합니다");
	expect(results.map((result) => result.status).toSorted()).toStrictEqual(["already_redeemed", "redeemed"]);
});
```
