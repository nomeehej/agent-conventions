---
layer: brief
checkedBy: `check.ts --rule 5.8`(자식 자리의 삼항, `&&` 왼쪽의 `length`, 전체를 숨기는 반환)
---

# JSX 분기별 `&&` 조건 표기와 삼항 제한

JSX 자식 자리의 요소 분기는 삼항 대신 분기마다 `&&`를 쓰고 `&&` 왼쪽에 숫자를 두지 않습니다.
삼항은 문자열, 숫자 같은 값 하나나 프롭으로 넘기는 요소 하나를 선택할 때만 씁니다.
컴포넌트 전체는 이른 `return null`로 숨깁니다.

JSX 분기는 각 요소 바로 앞에 표시 조건이 드러나도록 적습니다.
삼항은 둘째 요소의 표시 조건을 `?` 앞 조건의 반대로만 남깁니다.
그래서 읽는 쪽이 조건을 뒤집어 읽어야 합니다.

```mermaid
flowchart LR
	q1{"조건에 따라 JSX 자식으로<br>선택하는 대상이 요소인가?"} -- 예 --> q2{"컴포넌트 전체를<br>표시하지 않는가?"} -- 아니요 --> r3("분기마다 && 를 따로")
	q1 -- 아니요 --> r1("값 하나, 프롭 요소 하나는 삼항")
	q2 -- 예 --> r2("이른 반환으로 null")
```

| 표현할 내용 | 형태 |
| --- | --- |
| 조건에 따라 JSX 자식 자리에 요소를 표시함 | 분기마다 `&&`를 따로 씁니다. 참, 거짓 요소를 삼항 하나로 묶지 않습니다 |
| 컴포넌트 전체를 표시하지 않음 | `&&` 대신 이른 반환으로 `null`을 반환합니다 |
| 문자열, 숫자 같은 값 하나나 프롭으로 넘기는 요소 하나를 선택함. `endIcon={isOpen ? <ChevronUp /> : <ChevronDown />}`이 그 예 | 이때만 삼항을 씁니다 |

서로 다른 분기는 같은 판별값을 기준으로 조건이 겹치지 않게 적습니다.
`&&` 왼쪽에는 숫자를 두지 않고 길이, 개수는 비교식으로 바꿉니다.
거짓으로 평가되는 `0`과 `NaN`도 화면에 그대로 렌더됩니다.
숨긴 하위 트리의 상태를 보존해야 하면 5.5를 따릅니다.

참고: [React 문서: 논리 AND 연산자와 숫자 `0`
함정](https://react.dev/learn/conditional-rendering#logical-and-operator-).

**Incorrect 1 (JSX 두 분기를 삼항 하나로 묶습니다):**

```tsx
return (
	<section>
		{props.view === "chart" ? <ChartView /> : <TableView />}
	</section>
);
```

**Correct 1 (각 JSX 요소 앞에 표시 조건을 둡니다):**

```tsx
return (
	<section>
		{props.view === "chart" && <ChartView />}
		{props.view === "table" && <TableView />}
	</section>
);
```

**Incorrect 2 (`&&` 왼쪽에 숫자를 둬서 `0`이 렌더됩니다):**

```tsx
return <section>{selectedRows.length && <ProductBulkActionBar />}</section>;
```

**Correct 2 (`&&` 왼쪽에 불리언 비교식을 씁니다):**

```tsx
return <section>{selectedRows.length > 0 && <ProductBulkActionBar selectedRows={selectedRows} />}</section>;
```

**Incorrect 3 (컴포넌트 전체를 표시하지 않을 때 `&&`를 씁니다):**

```tsx
const ProductPanel = (props: ProductPanelProps) => {
	return props.isVisible && <section className={clsx("productPanel__root")}>{props.children}</section>;
};
```

**Correct 3 (컴포넌트 전체를 표시하지 않으면 이른 반환으로 끝냅니다):**

```tsx
const ProductPanel = (props: ProductPanelProps) => {
	if (!props.isVisible) return null;

	return <section className={clsx("productPanel__root")}>{props.children}</section>;
};
```

**Correct (프롭 값 하나는 삼항으로 선택합니다):**

```tsx
return <Badge tone={props.isSelected ? "accent" : "neutral"} />;
```
