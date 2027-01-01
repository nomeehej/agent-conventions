---
layer: full
readWhen: 본문의 선언 순서를 정할 때
---

# 컴포넌트 본문의 여섯 구획

본문은 외부 값, 상태, 조회, 조회 결과, 핸들러와 그 아래 이펙트, 화면 순서이며 JSX만 읽는 값은 화면에 둡니다.

컴포넌트 본문은 외부 값, 상태, 조회, 조회 결과, 핸들러, 화면의 여섯 구획 순서로 작성합니다.
상태와 API 호출이 섞이면 이 컴포넌트가 무엇을 조회하는지 한눈에 볼 수 없기 때문입니다.
해당하는 선언이 없는 구획은 건너뜁니다.

## 구성

| 순서 | 구획 | 두는 선언 |
| --- | --- | --- |
| 1 | 외부 값 | 번역, 라우터, 쿼리 클라이언트를 읽는 훅 |
| 2 | 상태 | `useState`, `useRef`, 컨텍스트, 스토어, URL 상태, 조회의 입력이 되는 값 |
| 3 | 조회 | 쿼리와 mutation의 훅. API 호출만 둡니다 |
| 4 | 조회 결과 | 조회 결과로 만들고 핸들러나 이펙트도 읽는 상태와 값. 대부분의 컴포넌트에는 없습니다 |
| 5 | 핸들러 | `handle*` 함수와 `useEffectEvent`. 이펙트는 그 바로 아래에 둡니다 |
| 6 | 화면 | JSX만 읽는 값과 함수, 이른 반환, JSX |

## 판단 기준

| 대상 | 위치 |
| --- | --- |
| 조회 결과로 만들고 JSX만 읽는 값 | 화면 구획에 둡니다 |
| 조회 결과로 만들지 않고 핸들러나 이펙트가 읽는 값 | 핸들러 구획에서 처음 읽는 자리의 바로 위에 둡니다 |
| 다른 조회의 입력이 되는 조회 결과 | 다음 조회의 인자로 바로 적습니다. 이름이 필요한 경우만 두 조회의 사이에 둡니다 |
| 커스텀 훅의 호출 | 반환하는 것에 따라 상태나 조회의 구획에 둡니다 |
| 커스텀 훅의 본문 | 같은 순서를 따릅니다. 화면 구획에는 반환값만 둡니다 |

## 유의 사항

- 렌더 중에 읽는 값은 읽는 자리보다 위에서 선언합니다. 이펙트의 의존성 배열도 그 줄에서 평가됩니다.
- 이른 반환은 모든 훅의 뒤에 두어 렌더마다 훅의 호출 개수를 유지합니다.
- 값에 이름을 붙일지는 6.3이 정합니다. 이 규칙은 붙인 이름의 자리를 정합니다.

참고: [React 문서: 훅 규칙, 조건부 반환 뒤에서 훅을 부르지
않습니다](https://react.dev/reference/rules/rules-of-hooks#only-call-hooks-at-the-top-level).

**Incorrect 1 (반환에서만 읽는 판정을 상태 구획에 둡니다):**

```tsx
export const OrderToolbar = () => {
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [isPanelOpen, setIsPanelOpen] = useState(false);
	const isClearDisabled = selectedIds.length === 0 || isPanelOpen;

	const handleClearButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedIds([]);
	};

	const handlePanelOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setIsPanelOpen(true);
	};

	useEffect(function showSelectedCount() {
		document.title = `주문 ${selectedIds.length}건 선택`;
	}, [selectedIds]);

	return (
		<section className={clsx("orderToolbar__root")}>
			<Button disabled={isClearDisabled} onClick={handleClearButtonClick}>
				비우기
			</Button>
			<Button onClick={handlePanelOpenButtonClick}>필터</Button>
			{isPanelOpen && <OrderFilterPanel />}
		</section>
	);
};
```

**Correct 1 (판정을 화면 구획에 둡니다):**

```tsx
export const OrderToolbar = () => {
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [isPanelOpen, setIsPanelOpen] = useState(false);

	const handleClearButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedIds([]);
	};

	const handlePanelOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setIsPanelOpen(true);
	};

	useEffect(function showSelectedCount() {
		document.title = `주문 ${selectedIds.length}건 선택`;
	}, [selectedIds]);

	const isClearDisabled = selectedIds.length === 0 || isPanelOpen;

	return (
		<section className={clsx("orderToolbar__root")}>
			<Button disabled={isClearDisabled} onClick={handleClearButtonClick}>
				비우기
			</Button>
			<Button onClick={handlePanelOpenButtonClick}>필터</Button>
			{isPanelOpen && <OrderFilterPanel />}
		</section>
	);
};
```

**Incorrect 2 (조회의 위아래에 외부 값, 상태, 조회 결과가 섞입니다):**

```tsx
export const ProductListSection = () => {
	const [urlParams] = useQueryStates(urlParsers);
	const responseProductListSuspense = useProductListSuspense({page: urlParams.page});
	const draftIds = responseProductListSuspense.data.items.filter((product) => product.status === "draft").map((product) => product.id);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const isEveryDraftSelected = draftIds.length > 0 && draftIds.every((id) => selectedIds.includes(id));
	const navigate = useNavigate();

	const handleDraftSelectButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedIds(draftIds);
	};

	const handleCompareButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		void navigate(`/products/compare?ids=${selectedIds.join(",")}`);
	};

	return (
		<section className={clsx("productListSection__root")}>
			<Button disabled={draftIds.length === 0} onClick={handleDraftSelectButtonClick}>
				작성 중인 상품 선택
			</Button>
			<Button onClick={handleCompareButtonClick}>비교</Button>
			{isEveryDraftSelected && <p>작성 중인 상품을 모두 선택했습니다.</p>}
			<Table rows={responseProductListSuspense.data.items} />
		</section>
	);
};
```

**Correct 2 (여섯 구획을 순서대로 둡니다):**

```tsx
export const ProductListSection = () => {
	const navigate = useNavigate();

	const [urlParams] = useQueryStates(urlParsers);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);

	const responseProductListSuspense = useProductListSuspense({page: urlParams.page});

	const draftIds = responseProductListSuspense.data.items.filter((product) => product.status === "draft").map((product) => product.id);

	const handleDraftSelectButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setSelectedIds(draftIds);
	};

	const handleCompareButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		void navigate(`/products/compare?ids=${selectedIds.join(",")}`);
	};

	const isEveryDraftSelected = draftIds.length > 0 && draftIds.every((id) => selectedIds.includes(id));

	return (
		<section className={clsx("productListSection__root")}>
			<Button disabled={draftIds.length === 0} onClick={handleDraftSelectButtonClick}>
				작성 중인 상품 선택
			</Button>
			<Button onClick={handleCompareButtonClick}>비교</Button>
			{isEveryDraftSelected && <p>작성 중인 상품을 모두 선택했습니다.</p>}
			<Table rows={responseProductListSuspense.data.items} />
		</section>
	);
};
```
