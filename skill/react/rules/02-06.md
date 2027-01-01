---
layer: full
readWhen: 뮤테이션 뒤 캐시를 갱신할 때
---

# 뮤테이션이 바꾼 쿼리의 `invalidateQueries` 갱신

뮤테이션이 바꾼 데이터를 소유한 키를 모두 `invalidateQueries`합니다.
`setQueryData`나 현재 키의 `refetch`로 대신하지 않으며, 낙관적 갱신은 대상이 아닙니다.

뮤테이션이 바꾼 서버 상태는 해당 데이터를 소유한 쿼리 키로 `invalidateQueries`하여 다시 맞춥니다.
낙관적 갱신과 사용자가 누르는 새로 고침 버튼은 이 규칙의 대상이 아닙니다.

## 판단 기준

```mermaid
sequenceDiagram
	participant S as 화면
	participant M as 뮤테이션
	participant A as 서버
	participant C as 쿼리 캐시
	S->>M: 저장 호출
	M->>A: 저장 요청
	A-->>M: 성공 응답
	M->>C: 관련 키 무효화
	C->>A: 활성 쿼리 다시 요청
	A-->>S: 새 응답
```

| 성공 뒤 갱신 방법 | 판정 |
| --- | --- |
| `invalidateQueries` | 변경된 서버 상태를 가리키는 관련 키를 함께 지정합니다 |
| `setQueryData`로 응답을 캐시에 직접 반영 | 목록, 요약뿐 아니라 단건 상세 키에도 쓰지 않습니다. 화면에서 대신 계산한 정렬, 집계, 갱신 시각이 서버와 어긋날 수 있습니다 |
| 현재 키의 `refetch()` | 관련 키 전체를 맞추는 수단으로 쓰지 않습니다. 다른 필터, 페이지 키와 요약 쿼리는 남습니다 |

무효화를 선택하는 기준은 구독자 수가 아니라 관련 키의 범위입니다.
`invalidateQueries`는 일치하는 쿼리를 오래된 상태로 표시합니다.
다만 비활성 쿼리까지 즉시 다시 요청한다고 가정하지 않습니다.

## 무효화 호출 조건

| 호출 조건 | 처리 |
| --- | --- |
| 쿼리 키 지정 | 문자열을 직접 적지 않고 쿼리 훅이 내보낸 키를 씁니다 |
| 무효화 대상이 여럿임 | 성공 콜백에서 나란히 호출합니다 |
| 다시 읽기를 마쳐야 저장 중 표시나 후속 동작을 끝낼 수 있음 | 성공 콜백에서 무효화 Promise를 반환하거나 `await`합니다 |
| 호출 위치 | 2.5를 따릅니다. 이펙트로 옮기지 않습니다 |

참고: [TanStack Query 문서: 뮤테이션 뒤
무효화](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations),
[TkDodo: React Query 뮤테이션 정복, 직접 갱신과
무효화](https://tkdodo.eu/blog/mastering-mutations-in-react-query#direct-updates).

**Incorrect 1 (현재 목록 키만 다시 읽어 다른 목록 조건과 요약 키를 놓칩니다):**

```tsx
const mutationProductSave = useProductSave({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			void responseProductListSuspense.refetch();
		},
	},
});
```

**Correct 1 (바뀐 데이터를 소유한 키를 무효화합니다):**

```tsx
const queryClient = useQueryClient();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 저장 요청
//
// @caution  상품을 저장하면 요약 집계도 변경되므로, 목록과 요약의 쿼리를 함께 무효화합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const mutationProductSave = useProductSave({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			void queryClient.invalidateQueries({queryKey: productListQueryKey()});
			void queryClient.invalidateQueries({queryKey: productSummaryQueryKey()});
		},
	},
});
```

**Incorrect (캐시를 손으로 조립하고 키를 문자열로 적습니다):**

```tsx
const mutationProductSave = useProductSave({
	mutation: {
		onSuccess: (saved, _variables, _onMutateResult, _context) => {
			queryClient.setQueryData(["products"], (previous = []) => [...previous, saved]);
		},
	},
});
```
