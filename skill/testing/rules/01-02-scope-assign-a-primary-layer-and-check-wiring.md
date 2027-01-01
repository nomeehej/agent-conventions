---
layer: full
readWhen: 층 사이의 중복을 정리할 때
---

# 테스트 층별 책임과 상위 층의 연결 확인

입력 조합은 책임이 있는 한 층에서 검증하고, 상위 층에는 화면, 엔드포인트,
명령마다 연결을 확인하는 대표 사례 하나를 둡니다.
계약이 다르면 입력이 같아도 두 사례를 남깁니다.

## 판단 기준

| 계약 | 주된 층 |
| --- | --- |
| 부품 하나의 프롭스에 따른 모양, 입력, 키보드와 마우스 조작, 접근성 | component |
| 화면 구역의 응답, URL, 화면이 만드는 주소 | integration |
| 화면에 도착하는 일, 화면 사이의 이동, 히스토리 | 앱 E2E |
| HTTP 엔드포인트의 응답, 권한, 남은 상태 | integration. 앱을 프로세스 안에 올리고 자기 DB를 실제 엔진으로 실행합니다(10.1, 10.2) |

같은 상태를 두 층에서 보지 않습니다.
부품의 선택, 열림, 오류 표시는 component에서 단언합니다.
integration은 구역이 그 부품에 값을 연결했는지만 확인합니다.

## 상위 층의 대표 사례

상위 층에서는 함수의 전체 경우의 수를 다시 순회하는 대신 연결이 끊겼을 때 실패할 사례를 선택합니다.
아래 층의 규칙이 이어졌는지 보는 대표 사례는 화면, 엔드포인트, 명령마다 하나입니다.
같은 입력을 쓴다는 이유만으로 서로 다른 계약의 테스트를 삭제하지 않습니다.

날짜 보정 함수는 보정 결과를, 화면 integration 테스트는 URL의 날짜가 실제 입력란에 반영되는 연결을 확인합니다.
두 사례를 유지합니다.
함수가 맞아도 바인딩이 틀릴 수 있기 때문입니다.

## 이동

| 이동에서 확인할 내용 | 층 |
| --- | --- |
| 화면의 링크나 버튼이 만드는 주소 | integration. 도착한 화면은 보지 않습니다 |
| 주소가 어느 화면으로 가는지, 다른 화면에 도착해 무엇이 보이는지 | 앱 E2E |
| 뒤로 가기와 새로 고침 뒤에 무엇이 남는지 | 앱 E2E |

참고: [Ham Vocke: 테스트 피라미드의 테스트 중복 피하기](https://martinfowler.com/articles/practical-test-pyramid.html),
[Kent C. Dodds: 테스트 층별 비용과 신뢰](https://kentcdodds.com/blog/write-tests).

**Incorrect 1 (화면에서 함수의 입력 조합을 모두 반복합니다):**

```ts
// test/reports/reports.integration.spec.ts
import { Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

const ranges = [
	{ start: "2026-03-01", end: "2026-01-01" },
	{ start: "2026-04-01", end: "2026-02-01" },
	{ start: "2026-05-01", end: "2026-03-01" },
];

for (const range of ranges) {
	test(`뒤집힌 기간 ${range.start}를 보정합니다`, async ({ page }) => {
		When("뒤집힌 기간이 있는 URL로 보고서 화면에 진입합니다");
		await page.goto(`/reports?startDate=${range.start}&endDate=${range.end}`);

		Then("시작일과 종료일이 제 순서로 표시됩니다");
		await expect(page.getByLabel("시작일")).toHaveValue(range.end);
		await expect(page.getByLabel("종료일")).toHaveValue(range.start);
	});
}
```

**Correct 1 (화면에서는 URL과 입력란의 연결을 대표 사례로 확인합니다):**

```ts
// test/reports/reports.integration.spec.ts
import { Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("뒤집힌 URL 기간이 입력란에 보정돼 표시됩니다", async ({ page }) => {
	When("뒤집힌 기간이 있는 URL로 보고서 화면에 진입합니다");
	await page.goto("/reports?startDate=2026-03-01&endDate=2026-01-01");

	Then("시작일과 종료일이 제 순서로 표시됩니다");
	await expect(page.getByLabel("시작일")).toHaveValue("2026-01-01");
	await expect(page.getByLabel("종료일")).toHaveValue("2026-03-01");
});
```
