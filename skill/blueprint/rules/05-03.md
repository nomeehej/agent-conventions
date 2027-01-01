---
layer: full
readWhen: `Scenarios`나 검사 명령을 쓰거나 테스트 케이스를 뽑을 때
---

# 상태 표 기반 테스트 시나리오 도출

검사는 구현 전에 `Scenarios` 표(`ID`, `구역`, `태그`, `시나리오`)로 쓰고 상태, mock 사례, 오류,
검증 표에 그 ID를 적습니다.
ID(`CPL-016`)는 바꾸지 않고 테스트 제목은 `[ID] 문장`입니다.

완료 기준은 구현 전에 화면 설계서에 시나리오로 적습니다.
테스트를 따로 생각해 내지 않고 설계서의 표에서 뽑습니다.
시나리오 ID가 설계서와 테스트를 잇습니다.

## 구성

| 설계서 항목 | 내용 | 테스트 |
| --- | --- | --- |
| `Loading, empty and errors`의 `상태별 화면` | 구역마다 대기, 빈 값, 실패와 `검사` 칸의 ID | 그 상태를 덮는 케이스 |
| `Data and API`의 `mock 사례` | `사례`, `API`, `변경 값`, `검사` | 케이스가 덮어쓰는 handler |
| `Errors`의 응답별 오류 표 | 코드마다 `반응`, `화면 문구`, `검사` 칸 | 그 응답을 mock으로 덮어쓰는 케이스 |
| `Validation` | 입력 규칙마다 `검사` 칸의 ID | 그 규칙을 어기는 입력의 케이스 |
| `Permissions` | 역할별 화면과 권한 미보유 시 화면 | 역할마다 다른 화면과 권한 없는 화면을 덮는 케이스 |
| `Responsive` | 폭 범위 행 | 그 폭에서 달라지는 구역을 덮는 케이스 |
| 구역 절의 흐름 갈래 | 조작 하나 | 케이스의 `When` 하나 |
| `Scenarios` 표 한 행 | `ID`, `구역`, `태그`, `시나리오` | 케이스 하나. 제목 `[ID] 문장` |
| `단계별 검사 명령` | 그 단계의 케이스를 선택하는 명령 | `--grep 'CPL-01'` |

## 시나리오

`Scenarios`는 `Check` 아래 테스트 파일마다 표 하나입니다.
표의 이름 줄에 테스트 파일 경로를 적습니다.
예: `` **`test/1-coupon-list/1.1-coupon-list.integration.spec.ts` 시나리오** ``
화면 하나를 열고 API를 mock으로 덮는 시나리오는 `integration` 파일에 둡니다.
앱으로 진입하거나 화면 사이를 오가는 시나리오는 `e2e` 파일에 둡니다.
층은 파일 이름에 드러나므로 표에 층 칸을 두지 않습니다.
표 안은 ID 순서로 둡니다.

| 칸 | 쓰는 법 |
| --- | --- |
| `ID` | 화면 약어와 세 자리 번호 `CPL-016`. 십의 자리가 `Plan`의 단계 순서. 1단계는 `CPL-00x`, 2단계는 `CPL-01x`. 정한 ID는 바꾸지 않음 |
| `구역` | 그 규칙을 적은 절. 대기와 오류 경계는 `[Loading, empty and errors](#loading-empty-and-errors)`나 그 상태를 보이는 구역, 빈 값은 보이는 구역, 응답 코드는 `[Errors](#errors)`, 입력 검사는 `[Validation](#validation)`, 역할은 `[Permissions](#permissions)`, 조회 인자는 `[Data and API](#data-and-api)`, 폭은 `[Responsive](#responsive)`가 있으면 그 절이고 없으면 구역 |
| `태그` | 우선순위 `high`, `mid`, `low` 하나. 빈 값과 실패는 `negative`, 그림 비교는 `visual`을 쉼표로 덧붙임 |
| `시나리오` | 테스트 제목의 문장 그대로. `~합니다`, `~입니다`로 끝나는 한 문장 |

다른 표와 본문은 시나리오를 ID 글자 `CPL-016`으로 가리킵니다.

## 유의 사항

- 상태 낱말은 대기, 빈 값, 실패, 성공입니다. 설계서와 테스트 제목에 같은 낱말을 씁니다.
- 구현 전에 케이스를 먼저 쓰면 `test.fixme`에 `Plan` 단계 번호를 적어 묶어 두고 그 단계의 `Done` 보고에서 풉니다.
- 수집 0건은 통과가 아닙니다. 검사 명령은 `--list`로 케이스 수부터 확인합니다.
- 설계서와 테스트의 ID, 문장, 태그는 `check-scenarios.mjs`로 대조합니다.

## 관련 규칙

- testing 2.1: 케이스 제목과 `Given`, `When`, `Then`의 꼴
- testing 6.1: API 응답을 덮고 실제 화면에서 단언하는 법
- 5.1: 단계와 검사 명령

참고: [Martin Fowler: Given When Then](https://martinfowler.com/bliki/GivenWhenThen.html),
[Martin Fowler: Specification By Example](https://martinfowler.com/bliki/SpecificationByExample.html).

**Incorrect 1 (상태 표에 검사 칸이 없고 검사 명령이 눈으로 하는 확인이라 테스트가 설계서와 따로 늘어납니다):**

```markdown
**상태별 화면**

| 구역 | 상태 | 화면 |
| --- | --- | --- |
| [Coupons table](#coupons-table) | 대기 | 대기 행 8줄 |
| [Coupons table](#coupons-table) | 빈 결과 | 안내와 초기화 버튼 |
| [Coupons table](#coupons-table) | 오류 | 표 자리만 다시 시도 |

**단계별 검사 명령**

| 단계 | 검사 명령 |
| --- | --- |
| 2 | 화면에서 확인 |
```

**Correct 1 (상태 표와 mock 사례에 시나리오 ID를 적고 테스트 파일 이름의 시나리오 표에 테스트 제목과 같은 문장을 씁니다):**

`docs/design/coupon-list.md`

```markdown
**단계별 검사 명령**

| 단계 | 검사 명령 |
| --- | --- |
| 2 | `npx playwright test --project=integration --grep 'CPL-01'` |

**상태별 화면**

| 구역 | 상태 | 화면 | 검사 |
| --- | --- | --- | --- |
| [Coupons table](#coupons-table) | 대기 | 대기 행 8줄 | CPL-011 |
| [Coupons table](#coupons-table) | 빈 값 | 안내와 초기화 버튼 | CPL-012 |
| [Coupons table](#coupons-table) | 실패 | 표 자리만 다시 시도. 코드별 반응은 [Errors](#errors) | - |

**mock 사례**

| 사례 | API | 변경 값 | 검사 |
| --- | --- | --- | --- |
| 쿠폰 없음 | `/api/coupons` | `items` = `[]` | CPL-012 |
| 중지 중 만료 | `/api/coupons/{couponId}/status` | 409 `COUPON_EXPIRED` | CPL-022 |

**`test/1-coupon-list/1.1-coupon-list.integration.spec.ts` 시나리오**

| ID | 구역 | 태그 | 시나리오 |
| --- | --- | --- | --- |
| CPL-011 | [Coupons table](#coupons-table) | mid | 첫 조회 중에는 대기 행 8줄이 표시됩니다 |
| CPL-012 | [Coupons table](#coupons-table) | mid, negative | 쿠폰이 없으면 안내와 초기화 버튼이 표시됩니다 |
| CPL-022 | [Errors](#errors) | mid, negative | 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시됩니다 |
```

```ts
// test/1-coupon-list/1.1-coupon-list.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

import { createGetCouponsStatus200 } from "@/service/__kubb/mock/coupons/get-coupons";
import { getCouponsHandler } from "@/service/__kubb/msw/coupons/get-coupons-handler";
import { makeCoupons } from "@/service/mock/make-coupons";

test("[CPL-012] 쿠폰이 없으면 안내와 초기화 버튼이 표시됩니다", { tag: ["@mid", "@negative"] }, async ({ mockApi, page }) => {
	Given("서버가 빈 쿠폰 목록을 응답합니다");
	mockApi.use(getCouponsHandler(createGetCouponsStatus200({ ...makeCoupons(), items: [], total: 0 })));

	When("쿠폰 목록에 진입합니다");
	await page.goto("/coupons");

	Then("빈 목록 안내와 초기화 버튼이 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("조건에 맞는 쿠폰이 없습니다.");
	await expect(page.getByRole("button", { name: "초기화" })).toBeVisible();
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상태 변경 409의 보류된 테스트
//
// @constraint  409 응답은 BE에서 확정한 spec으로 생성합니다.
// @temporary   Plan 3단계의 연동이 완료되면, fixme를 해제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
test.fixme("[CPL-022] 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시됩니다", { tag: ["@mid", "@negative"] }, async ({ page }) => {
	Given("쿠폰 목록을 열었습니다");
	await page.goto("/coupons");
});
```

**Correct (설계서의 시나리오 표와 테스트 제목을 대조합니다. 프로젝트의 `script/blueprint/`에 복사합니다):**

```js
// -----------------------------------------------------------------------------------------------------------------------------------------
// 설계서와 테스트의 시나리오 대조
//
// @desc        설계서의 시나리오 표와 테스트의 제목을 대조하며, 일치하지 않는 항목을 출력합니다.
// @constraint  프로젝트의 루트에서 node script/blueprint/check-scenarios.mjs <설계서>로 실행합니다.
// @constraint  시나리오 표의 행은 | ID | 구역 | 태그 | 시나리오 | 형식이며, 태그는 쉼표로 구분합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
import {readFileSync} from "node:fs";

const [docPath] = process.argv.slice(2);
const scenarioColumnCount = 4;
const doc = readFileSync(docPath, "utf8");
const docRows = new Map();
const testRows = new Map();
let testFile = null;

for (const line of doc.split("\n")) {
	if (line.startsWith("**")) {
		const name = /^\*\*`(.+\.spec\.ts)` 시나리오\*\*$/.exec(line);

		testFile = name === null ? null : name[1];
		continue;
	}

	const cells = line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim());

	if (testFile !== null && cells.length === scenarioColumnCount && /^[A-Z]+-\d{3}$/.test(cells[0])) {
		docRows.set(cells[0], {file: testFile, tags: cells[2], title: cells[3]});
	}
}

for (const file of new Set([...docRows.values()].map((row) => row.file))) {
	const source = readFileSync(file, "utf8");

	for (const match of source.matchAll(/test(?:\.fail|\.fixme)?\(\s*(["'])\[([A-Z]+-\d+)\] (.+?)\1,\s*\{\s*tag:\s*(\[[^\]]*\]|["'][^"']*["'])/g)) {
		const tags = [...match[4].matchAll(/@([\w-]+)/g)].map((tag) => tag[1]).join(", ");

		testRows.set(match[2], {file, tags, title: match[3]});
	}
}

const problems = [];

for (const [id, test] of testRows) {
	const row = docRows.get(id);
	if (row === undefined) {
		problems.push(`${id} 설계서에 없음`);
		continue;
	}

	for (const key of ["file", "title", "tags"]) {
		if (row[key] !== test[key]) problems.push(`${id} ${key}: 설계서 "${row[key]}", 테스트 "${test[key]}"`);
	}
}

for (const id of docRows.keys()) {
	if (!testRows.has(id)) problems.push(`${id} 테스트에 없음`);
}

for (const [id] of doc.matchAll(/\b[A-Z]+-\d{3}\b/g)) {
	if (!docRows.has(id)) problems.push(`${id} 시나리오 표에 없음`);
}

console.info(problems.length > 0 ? [...new Set(problems)].join("\n") : `${docPath}: 시나리오 ${docRows.size}개, 테스트와 일치`);
process.exit(problems.length > 0 ? 1 : 0);
```
