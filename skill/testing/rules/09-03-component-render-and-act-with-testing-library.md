---
layer: full
readWhen: 부품 setup, hover, Tab을 다룰 때
---

# 부품 테스트의 렌더와 조작 도구, 사례 사이의 정리

부품은 Testing Library의 `render`, 역할, 이름으로 다룹니다.
클릭과 입력은 `user-event`, hover와 Tab은 `vitest/browser`의 `userEvent`를 씁니다.

흉내 낸 DOM과 실제 브라우저에서 같은 코드로 실행되므로 환경을 바꿔도 사례를 다시 쓰지 않습니다.

| 할 일 | 도구 |
| --- | --- |
| 클릭, 입력, Enter와 Escape | `@testing-library/user-event` |
| hover, 끌기, 브라우저의 Tab 순서 | `vitest/browser`의 `userEvent`. 실제 브라우저에서만 실행합니다 |
| 부품이 읽는 서버 응답 | 프로젝트의 mock API. 프로젝트 계약이 부품의 직접 조회를 정한 경우에만 씁니다 |

`@testing-library/user-event`는 이벤트를 만들어 보냅니다.
브라우저의 포인터는 움직이지 않으므로 CSS의 `:hover`가 켜지지 않습니다.
흉내 낸 DOM에서는 코드가 듣는 hover 이벤트의 결과만 이 도구로 확인합니다.

사례가 끝나면 아래의 상태를 되돌립니다.

| 남는 상태 | 되돌리는 방법 |
| --- | --- |
| 렌더 | Vitest의 `globals`를 켜지 않은 프로젝트는 setup 파일의 `afterEach`에서 `cleanup`을 부릅니다. Testing Library는 전역 `afterEach`가 있을 때만 스스로 정리합니다 |
| 포인터의 자리 | `vitest/browser`의 `userEvent`로 옮긴 포인터는 다음 사례에 남습니다. `afterEach`에서 `userEvent.unhover`를 부릅니다 |
| 그 밖의 상태 | 3.3을 따릅니다 |

참고: [Testing Library 문서: cleanup](https://testing-library.com/docs/react-testing-library/api/#cleanup),
[Vitest 문서: 브라우저의 조작 API](https://vitest.dev/api/browser/interactivity).

**Incorrect 1 (만들어 보낸 이벤트로 `:hover`의 모양을 확인해 언제나 실패합니다):**

```tsx
// src/component/ui/fold/fold.browser.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { Fold } from "@/component/ui/fold/fold";

test("포인터를 올리면 제목에 밑줄이 생깁니다", async () => {
	const user = userEvent.setup();
	render(<Fold title="배송 정보">서울시 중구 세종대로 110</Fold>);
	const button = screen.getByRole("button", { name: "배송 정보" });

	await user.hover(button);

	expect(getComputedStyle(button).textDecorationLine).toBe("underline");
});
```

**Correct 1 (브라우저의 포인터를 올리고 사례가 끝나면 되돌립니다):**

```tsx
// src/component/ui/fold/fold.browser.test.tsx
import { render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { Fold } from "@/component/ui/fold/fold";

afterEach(async () => {
	await userEvent.unhover(document.body);
});

test("포인터를 올리면 제목에 밑줄이 생깁니다", async () => {
	render(<Fold title="배송 정보">서울시 중구 세종대로 110</Fold>);
	const button = screen.getByRole("button", { name: "배송 정보" });

	await userEvent.hover(button);

	expect(getComputedStyle(button).textDecorationLine).toBe("underline");
});
```

**Correct (setup 파일이 사례마다 렌더를 정리합니다):**

```ts
// test/_fixture/component-setup.ts
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
	cleanup();
});
```
