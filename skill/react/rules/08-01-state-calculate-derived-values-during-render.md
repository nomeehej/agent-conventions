---
layer: brief
---

# 파생값의 상태 복제 대신 렌더 중 계산

프롭스, 상태, search 파라미터, 응답에서 계산되는 값은 상태에 복제해 이펙트로 맞추지 않고 렌더 중에 계산합니다.
8.3의 스토어 채우기만 예외입니다.

현재 프롭스, 상태, search 파라미터, 응답으로 계산할 수 있는 값은 렌더 중에 구합니다.
`useState`에 복제해 `useEffect`로 동기화하면 추가 렌더와 값의 어긋남이 생기기 쉽습니다.
여러 화면이 공유하는 파생 판단을 스토어에 채우는 이펙트만 예외입니다.
허용 조건은 8.3을 따릅니다.

참고: [React 문서: 이펙트가 필요 없는 경우, 파생 상태](https://react.dev/learn/you-might-not-need-an-effect),
[React 문서: 상태 구조 정하기, 중복 상태 피하기](https://react.dev/learn/choosing-the-state-structure).

**Incorrect 1 (파생값을 이펙트로 다시 상태에 동기화합니다):**

```tsx
const [selectedIds, setSelectedIds] = useState<string[]>([]);
const [selectedCount, setSelectedCount] = useState(0);

useEffect(function countSelected() {
	setSelectedCount(selectedIds.length);
}, [selectedIds]);
```

**Correct 1 (같은 `selectedIds`에서 렌더 중에 바로 계산합니다):**

```tsx
const [selectedIds, setSelectedIds] = useState<string[]>([]);

return <SelectedCountBadge count={selectedIds.length} />;
```
