---
layer: brief
checkedBy: `check.ts --rule 3.7`(값을 끼워 조립한 이름)
---

# 수정자의 조건식 표기와 클래스 이름 조립 금지

수정자는 `tone === "positive" && "productsPage__rate--positive"`처럼 조건과 완성된 문자열로 값마다 한 줄씩 적고, 값을
끼워 이름을 조립하지 않습니다.
CSS에 수정자가 있는 값만 요소마다 나열합니다.
`MuiButtonProps["variant"]` 같은 라이브러리의 값은 수정자로 만들지 않고 라이브러리에 넘깁니다.

값을 끼워 이름을 조립하면 CSS와 사용처를 같은 문자열로 검색할 수 없습니다.

| 상황 | 작성 방법 |
| --- | --- |
| 값 하나에 수정자를 붙임 | `tone === "positive" && "productsPage__changeRate--positive"`처럼 씁니다 |
| 값이 여럿임 | 값마다 한 줄씩 적습니다. 여러 요소에 같은 값을 적용해도 요소마다 나열합니다 |
| 일부 값에만 CSS 수정자가 있음 | 해당 값만 나열하고 나머지는 기본 모습으로 둡니다. 값이 다섯이고 수정자가 둘이면 둘만 적습니다 |
| `MuiButtonProps["variant"]`처럼 라이브러리 타입을 그대로 받음 | 수정자를 만들지 않고 라이브러리에 넘깁니다. 라이브러리가 추가한 값을 우리 목록이 놓칠 수 있습니다 |
| 라이브러리와 별개인 우리 모습이 필요함 | 우리 어휘로 정의한 프롭을 따로 받습니다 |

수정자는 요소마다 적습니다.
요소 클래스 하나로 그 요소의 모양을 모두 알 수 있습니다.
CSS에도 결합자가 필요 없습니다.
수정자를 붙일 수 있는지는 3.2가 정합니다.

참고: [clsx 문서: 조건부 className 조립](https://github.com/lukeed/clsx#usage),
[Tailwind 문서: 클래스 이름을 동적으로 만들지 않습니다](https://tailwindcss.com/docs/detecting-classes-in-source-files).

**Incorrect 1 (클래스 이름을 값으로 조립합니다):**

```tsx
export interface TooltipProps {
	variant?: "fit" | "plain";
	children: ReactNode;
}

export const Tooltip = (props: TooltipProps) => (
	<div className={clsx("tooltip__root", props.variant && `tooltip__root--${props.variant}`)}>
		{props.children}
	</div>
);
```

**Correct 1 (값마다 한 줄로 나열합니다):**

```tsx
export interface TooltipProps {
	variant?: "fit" | "plain";
	children: ReactNode;
}

export const Tooltip = (props: TooltipProps) => (
	<div
		className={clsx(
			"tooltip__root",
			props.variant === "fit" && "tooltip__root--fit",
			props.variant === "plain" && "tooltip__root--plain",
		)}
	>
		{props.children}
	</div>
);
```

**Incorrect 2 (라이브러리가 정하는 값으로 수정자를 만듭니다):**

```tsx
export interface ButtonProps {
	variant?: MuiButtonProps["variant"];
	className?: string;
}

export const Button = (props: ButtonProps) => <MuiButton className={clsx("button__root", `button__root--${props.variant}`, props.className)} />;
```

**Correct 2 (라이브러리가 정하는 값은 수정자로 만들지 않고 그대로 넘깁니다):**

```tsx
export interface ButtonProps {
	variant?: MuiButtonProps["variant"];
	className?: string;
}

export const Button = (props: ButtonProps) => <MuiButton className={clsx("button__root", props.className)} variant={props.variant} />;
```

**Incorrect 3 (수정자가 없는 값까지 조립해 CSS에 없는 클래스를 붙입니다):**

```tsx
type Tone = "positive" | "negative" | "neutral" | "unknown";

<span className={clsx("productsPage__changeRate", `productsPage__changeRate--${tone}`)}>{formatAmount(amount)}</span>;
```

```css
.productsPage__changeRate--positive {
	color: var(--app-color-rise);
}

.productsPage__changeRate--negative {
	color: var(--app-color-fall);
}
```

**Correct 3 (CSS에 수정자가 있는 두 값만 적고 나머지는 기본 모습을 씁니다):**

```tsx
<span
	className={clsx(
		"productsPage__changeRate",
		tone === "positive" && "productsPage__changeRate--positive",
		tone === "negative" && "productsPage__changeRate--negative",
	)}
>
	{formatAmount(amount)}
</span>;
```

```css
.productsPage__changeRate--positive {
	color: var(--app-color-rise);
}

.productsPage__changeRate--negative {
	color: var(--app-color-fall);
}
```

**Correct (같은 값이 요소 셋의 수정자를 정하면 요소마다 나열을 반복합니다):**

```tsx
export interface UserCardProps {
	role: "owner" | "member";
	label: string;
	description: string;
}

export const UserCard = (props: UserCardProps) => (
		<div
			className={clsx(
				"userCard__root",
				props.role === "owner" && "userCard__root--owner",
				props.role === "member" && "userCard__root--member",
			)}
		>
			<span
				className={clsx(
					"userCard__title",
					props.role === "owner" && "userCard__title--owner",
					props.role === "member" && "userCard__title--member",
				)}
			>
				{props.label}
			</span>
			<p
				className={clsx(
					"userCard__description",
					props.role === "owner" && "userCard__description--owner",
					props.role === "member" && "userCard__description--member",
				)}
			>
				{props.description}
			</p>
		</div>
	);
```
