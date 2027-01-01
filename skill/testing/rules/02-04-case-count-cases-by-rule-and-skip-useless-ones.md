---
layer: full
readWhen: 사례를 늘리거나 뺄 때
---

# 지키는 규칙 단위의 사례 수와 쓰지 않는 사례의 기준

결과가 달라지는 구간마다 하나와 그 경계를 쓰고, 같은 규칙을 보는 사례가 있으면 그 사례를 고칩니다.
값 되적기, 타입이나 린터가 막는 내용, 라이브러리 동작, 단언 없음, 내부 함수 호출만 보기,
가벼운 층이 본 규칙은 쓰지 않습니다.

부품의 callback과 밖으로 나간 호출은 결과이므로 단언합니다.
사례를 쓰기 전에 이 사례가 깨지면 무엇을 알게 되는지 묻습니다.
답이 없는 사례는 쓰지 않습니다.
층이 무거울수록 성기게 씁니다.

## 쓰지 않는 사례

| 쓰지 않는 사례 | 이유 |
| --- | --- |
| 코드에 적힌 값을 그대로 다시 적는 사례 | 값을 바꾸면 테스트도 같이 바꿀 뿐입니다. 동작이 맞는지는 알 수 없습니다 |
| 타입이나 린터가 막는 규칙의 사례 | 테스트를 실행하기 전에 이미 실패합니다 |
| 조건이 없어 틀릴 수 없는 코드의 사례(그대로 넘기는 함수, 상수) | 깨질 수 없습니다 |
| 단언이 없거나 대신 넣은 내부 함수가 불렸는지만 보는 사례 | 결과가 틀려도 통과합니다. 부품의 callback과 밖으로 나간 호출은 결과이므로 여기에 들지 않습니다 |
| 라이브러리, 프레임워크, 생성된 코드의 동작을 보는 사례 | 프로젝트가 만든 규칙이 아닙니다 |
| 같은 규칙을 결과가 같은 값으로 되풀이하는 사례 | 둘째 사례부터는 새로 알게 되는 것이 없습니다 |
| 더 가벼운 층이 이미 본 규칙을 다시 보는 사례 | 같은 고장을 두 곳이 알립니다. 무거운 쪽은 더 느립니다(1.2) |

디자인이 정한 값을 공용 표에 두고 계산된 스타일과 비교하는 사례는 코드의 값을 다시 적는 사례가 아닙니다.
기대값의 출처가 코드가 아니기 때문입니다.

## 사례의 수

쓰는 사례의 수는 규칙의 종류가 정합니다.

| 규칙의 종류 | 사례 |
| --- | --- |
| 조건 없이 결과가 하나인 규칙 | 하나 |
| 값의 구간에 따라 결과가 달라지는 규칙 | 구간마다 하나와 경계의 양쪽(2.2) |
| 조건 여럿의 조합이 결과를 정하는 규칙 | 결과가 달라지는 조합마다 하나. 가능한 조합을 모두 쓰지 않습니다 |
| 결과를 바꾸지 않는 축(테마, 창 크기, 언어) | 한 번. 그 축으로 되풀이하지 않습니다 |
| 실패와 오류 | 코드가 다르게 처리하는 종류마다 하나(2.2) |

돈, 권한, 데이터 손실처럼 고장의 값이 큰 규칙은 더 촘촘하게 씁니다.
그때도 가장 가벼운 층에서 사례를 늘립니다.

사례의 수와 커버리지 수치는 목표로 삼지 않습니다.
기대값은 구현을 보지 않고 적습니다(2.3).

## 사례 하나의 길이

사례 하나의 길이는 층을 따릅니다.

| 층 | 세는 단위 | 사례 하나 |
| --- | --- | --- |
| unit | 규칙의 구간과 경계 | 입력 하나와 결과 하나. 표(`test.each`)로 묶습니다 |
| component | 뜻이 다른 상태와 조작 | 상태 하나를 그리고, 그 상태의 표시와 조작을 함께 봅니다 |
| integration | 화면 안에서 부품이 이어지는 행동 | 사용자의 행동 하나와 그 결과. 결과의 단언은 여럿 둡니다 |
| 앱 E2E | 화면 사이의 여정과 배선 | 여정 하나. 여정 전체가 `When` 하나입니다. 화면 안의 상태 조합은 넣지 않습니다 |

브라우저를 여는 사례는 단언 하나마다 나누지 않습니다.
준비가 비싸기 때문입니다.
나누는 기준은 단언이 아니라 행동입니다(2.1).

## 기한이 있는 사례

끝난 migration과 없앤 기능을 확인하는 사례는 그 고장이 아직 생길 수 있는 동안만 둡니다.
지우는 날과 이유를 테스트 위의 상자에 `@temporary`로 적고 그날이 지나면 지웁니다.
기한의 길이는 프로젝트 계약이 정합니다(1.6).
계약에 없으면 상자를 쓰는 사람이 날을 정합니다.
사용자의 브라우저에 남은 옛 값을 버리는 코드의 사례는 그 코드가 있는 동안 둡니다.

## 관련 규칙

- 2.5: 층마다 남기는 사례와 남기지 않는 사례
- 2.6: 이미 있는 사례를 지우거나 합치는 판정과 증거

참고: [ISTQB CTFL 4.2: 블랙박스 테스트 기법](https://astqb.org/4-2-black-box-test-techniques/),
[Kent C. Dodds: 적고 긴 테스트 쓰기](https://kentcdodds.com/blog/write-fewer-longer-tests),
[Google Testing Blog: 변경만 감지하는
해로운 테스트](https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html).

**Incorrect 1 (건수 표시 규칙 하나를 테마 둘과 값 다섯으로 되풀이해 화면을 열 번 엽니다):**

```ts
// test/order/order-list.integration.spec.ts
import { Given, Then } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

import { formatOrderCount } from "@/util/order/format-order-count";

for (const theme of ["light", "dark"]) {
	for (const count of [0, 1, 2, 999, 1000]) {
		test(`${theme} 테마에서 주문 ${count}건의 건수 표시가 맞습니다`, async ({ page }) => {
			Given(`주문이 ${count}건인 주문 목록을 열었습니다`);
			await page.goto(`/orders?theme=${theme}&count=${count}`);

			Then("건수 표시가 주문 수에 맞습니다");
			await expect(page.getByTestId("order-count")).toHaveText(formatOrderCount(count));
		});
	}
}
```

**Correct 1 (구간 셋과 그 경계를 가장 가벼운 층에서 표 하나로 봅니다):**

```ts
// src/util/order/format-order-count.test.ts
import { expect, test } from "vitest";

import { formatOrderCount } from "@/util/order/format-order-count";

test.each([
	{ count: 0, expected: "주문 없음" },
	{ count: 1, expected: "주문 1건" },
	{ count: 999, expected: "주문 999건" },
	{ count: 1000, expected: "주문 999건 이상" },
])("주문 $count건은 '$expected'로 표시합니다", (input) => {
	const label = formatOrderCount(input.count);

	expect(label).toBe(input.expected);
});
```
