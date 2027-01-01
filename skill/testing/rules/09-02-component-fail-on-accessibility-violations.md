---
layer: full
readWhen: 부품 테스트를 새로 두거나 axe 규칙을 끌 때
---

# 접근성 위반을 실패로 처리하는 부품 테스트

부품 테스트는 axe 위반을 실패로 올려 부품이나 토큰에서 고치며, 검사를 통째로 끄거나 요소를 빼지 않습니다.

부품 테스트는 axe로 접근성을 검사하고 위반을 테스트 실패로 올립니다.
경고로만 남기면 위반이 있어도 테스트가 통과하기 때문입니다.

## 환경별 판정

| 실행 환경 | axe가 판정하는 항목 |
| --- | --- |
| 실제 브라우저 | 구조와 색 대비 |
| 흉내 낸 DOM | 이름, label, 역할 같은 구조만 판정합니다. 색 대비는 위반이 아니라 판정 보류로 남습니다. 색이 다른 변형마다 브라우저 사례 하나로 확인합니다 |

## 위반 처리

| 상황 | 처리 |
| --- | --- |
| 새 프로젝트 | 첫 부품 테스트부터 위반을 실패로 봅니다 |
| 기존 프로젝트 | 위반 목록을 보고 고친 뒤 실패로 올립니다 |
| 당장 고칠 수 없는 위반 | 그 사례에서만 위반한 axe 규칙을 끄고 이유 한 줄을 적습니다. 고치면 지웁니다 |

## 검사 범위

팝업, dialog처럼 portal로 나간 요소는 연 뒤에 `document.body`를 검사합니다.
부품의 범위만 검사하면 portal의 내용이 빠지기 때문입니다.

검사 전체를 끄거나 요소를 검사에서 빼서 통과시키지 않습니다.
axe 규칙은 아래 경우에만 끕니다.

| 끌 수 있는 규칙 | 조건 | 이유 |
| --- | --- | --- |
| `color-contrast` | 흉내 낸 DOM | 그 환경은 색 대비를 판정하지 못합니다 |
| `region` | `document.body`를 검사하는 부품 테스트 | 부품 하나에는 화면의 landmark가 없습니다 |
| 위반한 규칙 | 당장 고칠 수 없는 위반이 있는 사례 하나 | 그 사례의 다른 규칙과 다른 사례의 검사는 그대로 남습니다 |

참고: [axe-core 문서: JSDOM 지원 범위](https://github.com/dequelabs/axe-core#supported-browsers).

**Incorrect 1 (위반을 경고로만 남겨 테스트가 통과합니다):**

```tsx
// src/component/ui/date-picker/date-picker.browser.test.tsx
import { render } from "@testing-library/react";
import axe from "axe-core";
import { test } from "vitest";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

test("접근성 위반이 없습니다", async () => {
	const view = render(<DatePicker label="시작일" value="2026-05-01" />);

	const result = await axe.run(view.container);

	console.warn(result.violations);
});
```

**Correct 1 (위반이 하나라도 있으면 테스트가 실패합니다):**

```tsx
// src/component/ui/date-picker/date-picker.browser.test.tsx
import { render } from "@testing-library/react";
import axe from "axe-core";
import { expect, test } from "vitest";

import { DatePicker } from "@/component/ui/date-picker/date-picker";

test("접근성 위반이 없습니다", async () => {
	const view = render(<DatePicker label="시작일" value="2026-05-01" />);

	const result = await axe.run(view.container);

	expect(result.violations).toEqual([]);
});
```
