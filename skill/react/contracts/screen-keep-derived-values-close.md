# Keep Derived Values Close to Where They Are Used

**Impact: MEDIUM (파생값의 출처를 유지하고 화면 상단의 별칭과 준비 코드를 줄입니다)**

`useState`와 프롭스에서 나온 조건 플래그, 표시값은 사용처에서 계산합니다.
화면 상단에 준비 코드로 모으지 않고, 훅 인자, JSX, 이펙트 내부의 좁은 스코프에 둡니다.
이 규칙은 소유 파일 안에서 계산 위치만 정합니다.
응답과 스토어의 출처는 `data-preserve-origin-chaining`이 정합니다.
이름을 붙일지는 `typescript/functions-name-a-value-only-for-recompute-or-judgment`가 정합니다.
이름을 붙인 값은 `composition-order-the-component-body-in-six-sections`의 구획에 둡니다.

| 이름을 붙인 값 | 구획 |
| --- | --- |
| JSX만 읽음 | 화면. `return`의 바로 위입니다 |
| 조회의 입력이 되고 조회 결과로 만들지 않음 | 상태 |
| 조회 결과로 만들고 핸들러나 이펙트도 읽음 | 조회 결과 |
| 조회 결과로 만들지 않고 핸들러나 이펙트가 읽음 | 핸들러 |

참고: [Kent C. Dodds: 코로케이션](https://kentcdodds.com/blog/colocation),
[React 문서: 중복 상태 피하기](https://react.dev/learn/choosing-the-state-structure#avoid-redundant-state).

**Incorrect 1 (쓰는 자리에서 먼 화면 상단에 플래그와 표시값을 쌓습니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 표 영역
//
// @desc        상품의 목록을 표로 표시하며, 선택된 행이 있는 경우 일괄 삭제 막대를 함께 표시합니다.
// @constraint  선택된 행은 URL에 저장하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductTableSection = () => {
	const [selectedRows, setSelectedRows] = useState<ProductRow[]>([]);

	const responseProductListSuspense = useProductListSuspense();

	const handleTableRowSelect: TableProps<ProductRow>["onRowSelect"] = (rows) => {
		setSelectedRows(rows);
	};

	const hasSelectedRows = selectedRows.length > 0;
	const bulkActionLabel = `${selectedRows.length}건 삭제`;

	return (
		<Fragment>
			<Table rows={responseProductListSuspense.data.items} onRowSelect={handleTableRowSelect} />

			{hasSelectedRows && <ProductBulkActionBar label={bulkActionLabel} />}
		</Fragment>
	);
};
```

**Correct 1 (선언을 그대로 두고 쓰는 자리에서 계산합니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 표 영역
//
// @desc        상품의 목록을 표로 표시하며, 선택된 행이 있는 경우 일괄 삭제 막대를 함께 표시합니다.
// @constraint  선택된 행은 URL에 저장하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ProductTableSection = () => {
	const [selectedRows, setSelectedRows] = useState<ProductRow[]>([]);

	const responseProductListSuspense = useProductListSuspense();

	const handleTableRowSelect: TableProps<ProductRow>["onRowSelect"] = (rows) => {
		setSelectedRows(rows);
	};

	return (
		<Fragment>
			<Table rows={responseProductListSuspense.data.items} onRowSelect={handleTableRowSelect} />

			{selectedRows.length > 0 && (
				<ProductBulkActionBar label={`${selectedRows.length}건 삭제`} />
			)}
		</Fragment>
	);
};
```

> 나머지 예시와 예외는 [full rule](../rules/06-03-screen-keep-derived-values-close.md)에 있습니다.
