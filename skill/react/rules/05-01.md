---
layer: brief
checkedBy: `check.ts --rule 5.1`(컴포넌트의 매개변수와 본문, 객체의 소문자 속성에 둔 컴포넌트 제외)
---

# 프롭스 구조분해 대신 `props` 체인 읽기

프롭스는 구조분해하지 않고 `props.id`처럼 읽습니다.

컴포넌트는 `props` 전체를 받고 사용처에서 `props.id`처럼 읽습니다.
React 문서의 구조분해 관례를 따르면 읽는 줄에 `id`만 남아 프롭인지 지역 값인지 시그니처까지 올라가야 알 수 있습니다.
시그니처, 본문, 중첩 함수 어디에서도 구조분해하지 않습니다.
객체 출처를 유지하는 기본 기준은 typescript 4.3을 따릅니다.

| 상황 | 처리 |
| --- | --- |
| `{...props}`로 그대로 전달함 | 구조분해가 아닙니다. 출처도 유지됩니다. 허용 조건은 3.4를 따릅니다 |
| 선택 프롭에 기본값이 필요함 | typescript 5.1을 따릅니다. 사용처에서 값을 직접 비교하면 기본값이 필요하지 않습니다 |

참고: [eslint-plugin-react: `destructuring-assignment` 규칙의 `never`
설정](https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/destructuring-assignment.md).

**Incorrect 1 (본문 첫 줄에서 구조분해합니다):**

```tsx
const UserCard = (props: UserCardProps) => {
	const { label, onSave } = props;
	return <button type="button" onClick={onSave}>{label}</button>;
};
```

**Correct 1 (`props`로 읽어 출처를 남깁니다):**

```tsx
const UserCard = (props: UserCardProps) => <button type="button" onClick={props.onSave}>{props.label}</button>;
```

**Incorrect (시그니처에서 구조분해합니다):**

```tsx
const UserCard = ({ label, onSave }: UserCardProps) => {
	return <button onClick={onSave}>{label}</button>;
};
```
