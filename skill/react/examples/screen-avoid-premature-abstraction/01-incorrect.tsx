// [!code error]
const buildEditHref = ({editHrefBase, row}: {editHrefBase: string; row: ProductRow}) =>
// [!code error]
	`${editHrefBase}${row.id}/`;

// [!code error]
const buildProductRows = (response: ProductListResponse) =>
// [!code error]
	response.data.items.map((product) => ({id: product.id, name: product.name}));

export const ProductListTable = (props: ProductListTableProps) => {
// [!code error]
	const responseProductListSuspense = useProductListSuspense({}, {query: {select: buildProductRows}});

	return responseProductListSuspense.data.map((row) => (
// [!code error]
		<a href={buildEditHref({editHrefBase: props.editHrefBase, row})} key={row.id}>
			{row.name}
		</a>
	));
};
