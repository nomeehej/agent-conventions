---
layer: brief
checkedBy: `check.ts --rule 3.1`(바로 적은 문자열, `+`, `join()`, 삼항, 수정자와 받은 `className`의 차례)
---

# `clsx()`를 사용한 클래스 조합

TSX의 `className`은 하나여도 `clsx()`에 기본 클래스, 수정자, 받은 `className`의 차례로 적습니다.
`+`, `join()`, 삼항 연산자로 클래스를 조합하거나 선택하지 않습니다.

클래스가 하나일 때부터 `clsx()`로 시작해 두면 모든 `className`이 한 형태로 검색됩니다.
수정자를 더할 때도 인자만 늘어납니다.
클래스 이름에 값을 끼워 넣지 않는 규칙은 3.7이 정합니다.

참고: [clsx 문서: 조건부 className 조립](https://github.com/lukeed/clsx#usage).

**Incorrect 1 (문자열 연결로 클래스 조합을 숨깁니다):**

```tsx
<button type="button" className={"productsPage__listButton " + (isActive ? "productsPage__listButton--active" : "")}>
	목록
</button>
```

**Correct 1 (기본 클래스와 수정자를 `clsx()`로 조합합니다):**

```tsx
<button
	type="button"
	className={clsx(
		"productsPage__listButton",
		isActive && "productsPage__listButton--active",
	)}
>
	목록
</button>
```

**Incorrect 2 (받은 `className`을 기본 클래스보다 앞에 적습니다):**

```tsx
export interface PanelProps {
	className?: string;
}

export const Panel = (props: PanelProps) => <section className={clsx(props.className, "panel__root")} />;
```

**Correct 2 (받은 `className`을 마지막에 적습니다):**

```tsx
export interface PanelProps {
	className?: string;
}

export const Panel = (props: PanelProps) => <section className={clsx("panel__root", props.className)} />;
```
