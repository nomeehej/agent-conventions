---
layer: full
readWhen: 층마다 남길 사례를 정할 때
---

# 층마다 남기는 사례와 남기지 않는 사례의 기준

사례는 그 층이 시작하는 것이 있어야 보이는 규칙만 확인합니다.
앱이나 브라우저를 여는 표의 행은 분기가 서로 다르며, 쿼리의 판정은 경계 양쪽 행을 남깁니다.

그 층이 시작하는 것이 없어도 보이는 규칙은 더 가벼운 층에 둡니다.
사례의 비용은 단언의 수가 아니라 사례가 시작하는 것이 정합니다.

## 판단 기준

| 사례가 시작하는 것 | 남기는 사례 | 남기지 않는 사례 |
| --- | --- | --- |
| 없음(함수) | 결과가 달라지는 구간마다 하나와 그 경계, 오류의 종류마다 하나 | 같은 구간을 값만 바꾼 행, 타입이 막는 입력 |
| 부품 하나 | 상태마다 달라지는 글과 조작의 결과, 키와 포커스, 접근성, 디자인의 공용 값과 비교하는 모양 | 글만 다른 변형, 상태에 따라 바뀌지 않는 글을 그대로 읽는 사례, 클래스 이름과 DOM 구조, 함수의 사례가 이미 본 계산 |
| 화면 하나 | 주소와 상태의 연결, 여러 부품이 함께 쓰는 조회, 응답에 따른 구역 | 부품 하나 안의 상태 조합, 부품의 사례가 이미 본 대기와 오류 |
| 프로세스 안의 앱과 DB | 엔드포인트의 분기마다 하나, 권한 규칙마다 하나, 요청 뒤에 남은 상태 | 같은 분기를 값만 바꾼 행, 함수의 사례가 이미 본 판정 |
| 실제 프로세스 | 명령마다 종료 코드와 출력의 흐름, 신호 처리, 설치, 실제 셸 | 인자 조합의 표, 실행 방식마다 되풀이한 같은 사례 |
| 브라우저의 앱 | 화면마다 대표 흐름 하나, 브라우저가 필요한 까닭이 있는 사례 | 읽고 누르기만 하는 사례, 반복문으로 되풀이한 진입, 화면 안의 상태 조합 |

화면을 흉내 낸 DOM에서 시작하지 않는 프로젝트는 화면 하나의 사례도 브라우저의 앱에서 실행합니다.
그 사례는 `화면 하나` 행을 따릅니다.

브라우저의 앱에서 화면이 이어졌는지 보는 대표 흐름은 읽고 누르기만 해도 화면마다 하나 남깁니다.
그 사례의 까닭은 연결입니다(1.7).

## 표로 쓴 사례

앱과 DB, 프로세스, 브라우저를 시작하는 테스트의 표(`test.each`)는 행마다 코드의 다른 분기를 지나갑니다.
같은 분기를 값만 바꿔 지나가는 행은 그 판정을 맡은 함수의 unit 테스트로 옮깁니다.
판정이 쿼리에 있으면 옮길 함수가 없으므로 경계의 양쪽 행을 남깁니다.

## 관련 규칙

- 2.4: 사례의 수와 어느 층에서도 쓰지 않는 사례
- 1.1: 새 사례의 층을 선택하는 순서
- 1.2: 아래 층의 규칙이 이어졌는지 보는 대표 사례
- 1.7: 브라우저가 필요한 까닭
- 10.3: 엔드포인트의 분기
- 2.6: 이미 있는 사례를 지우거나 옮기는 판정

참고: [Ham Vocke: 테스트 피라미드의 테스트 중복 피하기](https://martinfowler.com/articles/practical-test-pyramid.html).

**Incorrect 1 (잘못된 인자 넷마다 명령의 프로세스를 띄웁니다):**

```ts
// src/command/export-orders.e2e.test.ts
import { spawnSync } from "node:child_process";

import { expect, test } from "vitest";

import { Then, When } from "@test/_fixture/scenario";

test.each(["2026-00", "2026-13", "202605", ""])("달 '%s'의 내보내기를 거절합니다", (month) => {
	When("잘못된 달로 명령을 실행합니다");
	const result = spawnSync("node", ["dist/export-orders.js", `--month=${month}`], { encoding: "utf8" });

	Then("형식 안내를 적고 종료 코드 1로 끝납니다");
	expect(result.status).toBe(1);
	expect(result.stderr).toBe("달은 2026-05처럼 적어 주십시오.\n");
});
```

**Correct 1 (인자의 판정은 함수의 표가 보고 프로세스는 거절의 종료 코드와 출력을 한 번 봅니다):**

```ts
// src/util/date/is-month.test.ts
import { expect, test } from "vitest";

import { isMonth } from "@/util/date/is-month";

test.each([
	{ text: "2026-01", valid: true },
	{ text: "2026-12", valid: true },
	{ text: "2026-00", valid: false },
	{ text: "2026-13", valid: false },
	{ text: "202605", valid: false },
	{ text: "", valid: false },
])("달 '$text'의 판정은 $valid입니다", (input) => {
	expect(isMonth(input.text)).toBe(input.valid);
});
```
```ts
// src/command/export-orders.e2e.test.ts
import { spawnSync } from "node:child_process";

import { expect, test } from "vitest";

import { Then, When } from "@test/_fixture/scenario";

test("잘못된 달의 내보내기는 형식 안내를 적고 종료 코드 1로 끝납니다", () => {
	When("잘못된 달로 명령을 실행합니다");
	const result = spawnSync("node", ["dist/export-orders.js", "--month=2026-13"], { encoding: "utf8" });

	Then("형식 안내를 적고 종료 코드 1로 끝납니다");
	expect(result.status).toBe(1);
	expect(result.stderr).toBe("달은 2026-05처럼 적어 주십시오.\n");
});
```

**Correct (주문 목록의 사례를 시작하는 것에 따라 나눕니다):**

```text
시작하는 것   파일                             남긴 사례
없음          format-order-count.test.ts       0건, 1건, 999건, 1000건의 표시
부품 하나     order-filter.browser.test.tsx    방향키로 상태를 선택, 열고 닫은 뒤의 포커스, 접근성
화면 하나     order-list.integration.spec.ts   주소의 상태가 필터와 목록에 함께 반영됨
앱과 DB       order.route.integration.test.ts  생성과 조회 성공, 수량 0의 거절, 남의 주문
브라우저의 앱 order-list.e2e.spec.ts           목록에서 상세로 이동하고 뒤로 가면 필터가 남음

두지 않은 사례
화면 하나     건수 1000건의 표시               format-order-count.test.ts가 봄
앱과 DB       수량 -1, 1.5, 1001의 거절        order.schema.test.ts가 봄
```
