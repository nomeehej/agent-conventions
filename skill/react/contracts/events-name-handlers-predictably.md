# Name Handlers Predictably

**Impact: MEDIUM (이벤트 흐름을 이름으로 검색할 수 있습니다)**

이벤트 핸들러는 `handle` 접두사에 대상과 역할을 붙입니다.
`on*` 프롭에 연결하는 핸들러의 이름은 `handle` + 대상 + 프롭 이름에서 `on`을 뗀 부분입니다.
`handleTableRowSelect`, `handleProductSave`가 그 예입니다.
대상은 프롭이 있는 요소나 컴포넌트 또는 그 동작이 다루는 도메인 대상입니다.
대상은 컴포넌트에 핸들러가 하나뿐이어도 넣습니다.
핸들러가 늘 때 먼저 있던 이름을 바꾸지 않기 위해서입니다.
`addEventListener`에 넘기는 핸들러도 `handleWindowResize`처럼 대상과 이벤트를 넣습니다.

`on*`은 프롭 이름에만 씁니다.
`onClick`을 처리하는 구현은 `handleRowClick`처럼 이름 짓습니다.

참고: [React 문서: 핸들러는 handle로 시작](https://react.dev/learn/responding-to-events#adding-event-handlers),
[React 문서: 핸들러 프롭은 on으로 시작](https://react.dev/learn/responding-to-events#naming-event-handler-props).

**Incorrect 1 (구현에 `on*`을 쓰고 대상이 이름에 없어 같은 이름이 겹칩니다):**

```ts
import type {MouseEventHandler} from "react";

// 목록 항목과 저장 버튼 둘 다 클릭을 받습니다. 이름에 대상이 없어 뒤에 번호가 붙습니다.
const onClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	toggleSelection();
};

// 저장은 뮤테이션 콜백이 이어서 처리합니다.
const onClick2: MouseEventHandler<HTMLButtonElement> = (event) => {
	event.preventDefault();
};
```

**Correct 1 (`handle` 접두사와 대상, 이벤트가 드러나는 이름을 씁니다):**

```ts
import type {MouseEventHandler} from "react";

const handleListItemClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	toggleSelection();
};

// 저장은 뮤테이션 콜백이 이어서 처리합니다.
const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (event) => {
	event.preventDefault();
};
```

> 나머지 예시와 예외는 [full rule](../rules/09-01-events-name-handlers-predictably.md)에 있습니다.
