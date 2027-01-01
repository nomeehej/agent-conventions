---
layer: brief
checkedBy: `check.ts --rule 9.2`(인라인 래퍼, `With<인자>`, 이름 붙여 반환한 핸들러, 값 없는 커링)
---

# 프롭이 넘기지 않는 핸들러 인자의 커링 전달

프롭이 주는 값 말고 호출부의 값이 더 필요하면 `onClick={handleItemClick(item.id)}`처럼 커링합니다.

콜백 프롭이 넘겨 주는 값만으로 모자라 호출부의 값(목록 항목, `id`)이 더 필요하면 커링합니다.
팩토리가 호출부의 값을 받습니다.
안쪽 함수는 프롭이 넘겨 주는 인자를 받습니다.
반환한 함수는 JSX에 직접 전달합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"프롭이 넘겨 주는 값만으로<br>충분한가?"} -- 예 --> r1("이름 붙인 핸들러를 그대로 전달")
	q1 -- 아니요 --> r2("커링 팩토리를 JSX에 전달")
```

| 상황 | 처리 |
| --- | --- |
| 프롭이 넘겨 주는 값만으로 충분함. 이벤트 객체, `(id) => void`의 `id`가 그 예 | 커링하지 않고 이름 붙인 핸들러를 그대로 넘깁니다 |
| 호출부의 값이 더 필요함. 이벤트를 받지 않는 `() => void` 프롭도 같음 | 커링 팩토리를 넘깁니다. `onRemove={handleProductRemove(product.id)}` |
| `useEffectEvent` 반환 함수임 | DOM 이벤트 매개변수나 커링을 덧붙이지 않습니다. JSX 이벤트 프롭에 넘길 수 없는 함수입니다(8.5) |

## 팩토리 형식

| 작성할 부분 | 기준 |
| --- | --- |
| 팩토리 이름 | 커링 없는 핸들러처럼 `handle*`을 씁니다. `With<인자>`는 붙이지 않습니다. 호출 인자로 용도를 알 수 있기 때문입니다 |
| 반환 타입 | 3.1에 따라 React 별칭이나 `<래퍼 이름>Props`의 프롭 타입을 씁니다 |
| 함수 형태 | 화살표 두 단계로 적습니다. 안쪽 함수에 별도 이름을 붙여 반환하지 않습니다 |
| 반환 전 준비 계산 | 있을 때만 바깥 블록 본문을 엽니다. 반환하는 화살표는 이름을 붙이지 않습니다 |

**Incorrect 1 (인라인 래퍼로 인자를 넘깁니다):**

```tsx
<Button onClick={(_event) => handleListItemClick(product.id)}>{product.name}</Button>;
```

**Correct 1 (JSX에는 팩토리 호출만 두고 감싸는 화살표를 만들지 않습니다):**

```tsx
<Button onClick={handleListItemClick(product.id)}>{product.name}</Button>;
```

**Incorrect 2 (안쪽 핸들러에 별도 이름을 붙이고 팩토리에 `With` 접미사를 붙입니다):**

```tsx
const handleListItemClickWithProductId = (productId: string): MouseEventHandler<HTMLButtonElement> => {
	const handleListItemClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		toggleSelection(productId);
	};

	return handleListItemClick;
};
```

**Correct 2 (추가 인자는 바깥 함수, 이벤트는 안쪽 함수입니다):**

```tsx
import type {MouseEventHandler} from "react";

const handleListItemClick =
	(productId: string): MouseEventHandler<HTMLButtonElement> =>
	(_event) => {
		toggleSelection(productId);
	};
```
