---
layer: brief
checkedBy: `check.ts --rule 8.4`(`useState`의 갱신 함수에 같은 상태를 읽는 값)
---

# 이전 상태 기반 갱신의 함수형 `setState` 사용

다음 상태가 현재 상태에 의존하면 `setCount((current) => current + 1)`처럼 함수형으로 갱신합니다.

다음 상태가 현재 상태 값에 의존하면 바깥 변수를 직접 읽지 않고 함수형 업데이터를 씁니다.
한 이벤트 안에서 두 번 갱신하거나, `await` 뒤나 오래 유지되는 클로저 안에서 갱신하면 결과가 갈립니다.
한 번만 부르는 갱신은 두 형태가 같은 결과를 냅니다.
그래도 형태를 하나로 고정해 자리마다 다시 판단하지 않습니다.

참고: [React 문서: useState, 이전 상태로 갱신하기](https://react.dev/reference/react/useState),
[React 문서: 상태는 렌더마다 찍히는 스냅샷](https://react.dev/learn/state-as-a-snapshot#state-over-time).

**Incorrect 1 (오래 유지되는 콜백이 등록 시점의 상태를 계속 참조합니다):**

```tsx
const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

useEffect(function watchUserJoined() {
	return subscribeToUserJoined((joinedUserId) => {
		setSelectedUserIds([...selectedUserIds, joinedUserId]);
	});
}, []);
```

**Correct 1 (함수형 업데이터로 항상 최신 상태를 기준으로 갱신합니다):**

```tsx
const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

useEffect(function watchUserJoined() {
	return subscribeToUserJoined((joinedUserId) => {
		setSelectedUserIds((currentUserIds) => [...currentUserIds, joinedUserId]);
	});
}, []);
```
