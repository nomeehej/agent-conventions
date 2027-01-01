---
layer: brief
checkedBy: `check.ts --rule 2.4`(`response…`, `mutation…`, 스토어의 구조분해와 별칭)
---

# JSX까지 유지하는 응답, 뮤테이션, 스토어의 원본 이름

`response…`, `mutation…`, `<이름>Store`는 구조분해나 별칭 없이 JSX, 핸들러, 이펙트까지 원본 이름으로 읽습니다.

TanStack Query 문서의 `const {data} = useQuery()` 구조분해는 JSX에 `data`만 남겨 어느 응답의 값인지 알 수 없게 합니다.
스토어 훅의 반환값은 `permissionStore`처럼 `<이름>Store`로 받습니다.
핸들러, 이펙트 안에서도 `responseProductSearchSuspense.data.items`처럼 출처를 유지합니다.

| 함께 판단할 내용 | 기준 |
| --- | --- |
| 객체 구조분해와 별칭 | typescript 4.3 |
| 쿼리 결과 가공 | 2.2에 따라 `query.select`에서 처리합니다. 받는 쪽의 별칭은 깊이를 줄이지 못하고 출처만 지웁니다 |
| 프롭스 접근 | 5.1 |

**Incorrect 1 (구조분해로 출처가 흐려집니다):**

```tsx
const {items, total} = responseProductListSuspense.data;

<Fragment>
	<List rows={items} />
	<p className={clsx("productsPage__count")}>총 {total}건</p>
</Fragment>;
```

**Correct 1 (원본 객체의 속성을 직접 읽어 출처를 유지합니다):**

```tsx
<Fragment>
	<List rows={responseProductListSuspense.data.items} />
	<p className={clsx("productsPage__count")}>총 {responseProductListSuspense.data.total}건</p>
</Fragment>;
```

**Incorrect 2 (이펙트 의존성도 구조분해한 이름으로 적어 출처가 드러나지 않습니다):**

```ts
const {items} = responseProductSearchSuspense.data;

useEffect(function reportNoResult() {
	if (items.length > 0) return;

	reportEmptySearch(urlParams.keyword);
}, [items, urlParams.keyword]);
```

**Correct 2 (이펙트 안에서도 원본 이름 그대로 씁니다):**

```ts
useEffect(function reportNoResult() {
	if (responseProductSearchSuspense.data.items.length > 0) return;

	reportEmptySearch(urlParams.keyword);
}, [responseProductSearchSuspense.data, urlParams.keyword]);
```
