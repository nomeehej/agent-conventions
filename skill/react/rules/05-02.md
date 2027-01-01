---
layer: brief
checkedBy: Biome(`noNestedComponentDefinitions`, 컴포넌트 정의만)
---

# 컴포넌트 안 컴포넌트 정의 금지

컴포넌트 본문 안에는 다른 컴포넌트나 `renderRow(row)`처럼 JSX를 반환하는 함수를 정의하지 않습니다.

부모가 다시 렌더될 때마다 자식 컴포넌트 타입이 새로 만들어져
재마운트, 포커스 초기화, 애니메이션 재시작, 이펙트 재실행이 생깁니다.
JSX 조각은 쓰는 자리에 그대로 적고 두 곳에서 쓰면 두 자리에 적습니다.
컴포넌트로 만들지는 5.10이 정합니다.

참고: [React 문서: 컴포넌트 정의를 중첩하지
않습니다](https://react.dev/learn/your-first-component#nesting-and-organizing-components),
[React 문서: 같은 자리의 다른 컴포넌트는 상태를
잃습니다](https://react.dev/learn/preserving-and-resetting-state#different-components-at-the-same-position-reset-state).

**Incorrect 1 (렌더마다 새 컴포넌트 타입을 만듭니다):**

```tsx
// component/widget/user-card/user-card.tsx
export const UserCard = (props: UserCardProps) => {
	const Avatar = () => {
		return (
			<img
				className={clsx(
					"userCard__avatar",
					props.theme === "dark" && "userCard__avatar--dark",
				)}
				src={props.user.avatarUrl}
				alt={props.user.name}
			/>
		);
	};

	return (
		<section>
			<Avatar />
		</section>
	);
};
```

**Correct 1 (한 곳에서만 쓰는 JSX 조각은 쓰는 자리에 그대로 적습니다):**

```tsx
// component/widget/user-card/user-card.tsx
export const UserCard = (props: UserCardProps) => (
	<section>
		<img
			className={clsx(
				"userCard__avatar",
				props.theme === "dark" && "userCard__avatar--dark",
			)}
			src={props.user.avatarUrl}
			alt={props.user.name}
		/>
	</section>
);
```
