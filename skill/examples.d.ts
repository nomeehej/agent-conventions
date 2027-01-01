// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제에 사용되는 이름의 선언
//
// @desc  예제에서 `import` 없이 사용하는 이름을 선언하며, 실제 스택의 이름은 설치된 패키지의 타입으로 연결합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "*.css";
declare module "*.svg";

interface ImportMeta {
	env: Record<string, string | undefined>;
}

declare const useState: typeof import("react").useState;
declare const useEffect: typeof import("react").useEffect;
declare const useMemo: typeof import("react").useMemo;
declare const useRef: typeof import("react").useRef;
declare const useTransition: typeof import("react").useTransition;
declare const useDeferredValue: typeof import("react").useDeferredValue;
declare const useEffectEvent: typeof import("react").useEffectEvent;
declare const useId: typeof import("react").useId;
declare const useImperativeHandle: typeof import("react").useImperativeHandle;
declare const startTransition: typeof import("react").startTransition;
declare const memo: typeof import("react").memo;
declare const createContext: typeof import("react").createContext;
declare const Suspense: typeof import("react").Suspense;
declare const Fragment: typeof import("react").Fragment;
declare const Activity: typeof import("react").Activity;
declare const QueryClient: typeof import("@tanstack/react-query").QueryClient;
declare const useSuspenseQuery: typeof import("@tanstack/react-query").useSuspenseQuery;
declare const useSuspenseQueries: typeof import("@tanstack/react-query").useSuspenseQueries;
declare const useQueryClient: typeof import("@tanstack/react-query").useQueryClient;
declare const useQueryErrorResetBoundary: typeof import("@tanstack/react-query").useQueryErrorResetBoundary;
declare const Route: typeof import("react-router").Route;
declare const Routes: typeof import("react-router").Routes;
declare const useNavigate: typeof import("react-router").useNavigate;
declare const useSearchParams: typeof import("react-router").useSearchParams;
declare const useLocation: typeof import("react-router").useLocation;
declare const Outlet: typeof import("react-router").Outlet;
declare const parseAsInteger: typeof import("nuqs").parseAsInteger;
declare const parseAsString: typeof import("nuqs").parseAsString;
declare const useQueryStates: typeof import("nuqs").useQueryStates;
declare const isNotNil: typeof import("es-toolkit").isNotNil;
declare const orderBy: typeof import("es-toolkit").orderBy;
declare const sortBy: typeof import("es-toolkit").sortBy;
declare const sumBy: typeof import("es-toolkit").sumBy;
declare const uniq: typeof import("es-toolkit").uniq;
declare const MuiButton: typeof import("@mui/material").Button;
declare const MuiTableRow: typeof import("@mui/material").TableRow;
declare const clsx: typeof import("clsx").clsx;
declare const dayjs: typeof import("dayjs").default;
type ReactNode = import("react").ReactNode;
type ReactElement = import("react").ReactElement;
type Context<T> = import("react").Context<T>;
type ButtonHTMLAttributes<T> = import("react").ButtonHTMLAttributes<T>;
type CSSProperties = import("react").CSSProperties;
type MuiButtonProps = import("@mui/material").ButtonProps;
type TableCellProps = import("@mui/material").TableCellProps;
type MuiTableRowProps = import("@mui/material").TableRowProps;
type Ref<T> = import("react").Ref<T>;
type MouseEventHandler<T = Element> = import("react").MouseEventHandler<T>;
type ChangeEventHandler<T = Element> = import("react").ChangeEventHandler<T>;
type SubmitEventHandler<T = Element> = import("react").SubmitEventHandler<T>;
type RefObject<T> = import("react").RefObject<T>;
type HTMLAttributes<T> = import("react").HTMLAttributes<T>;

type ProductStatus = "draft" | "active" | "hidden";
declare const product_status: {readonly draft: "draft"; readonly active: "active"; readonly hidden: "hidden"};
type ProductStatusFilter = ProductStatus | "all";
interface Product {
	id: string;
	name: string;
	price: number;
	stock: number;
	status: ProductStatus;
	categoryId: string;
	ownerId: string;
	bodyHtml: string;
	updatedAt: string;
}
type ProductRecord = Product;
interface ProductRow extends Row {
	status: ProductStatus;
	stock: number;
	lockedAt?: string;
	ownerId: string;
}
interface ProductCategory {
	id: string;
	name: string;
}
interface ProductCategoryNode extends ProductCategory {
	children: ProductCategoryNode[];
}
interface ProductChange {
	productId: string;
	stock: number;
}
interface ProductSummary {
	changeRate: number | null;
}
interface ProductDraft {
	name: string;
	price: number;
	tags: string[];
	attachments: File[];
}
interface ProductFormValues {
	name: string;
	description: string;
	categoryId: string;
}
type ProductEditorFormValues = ProductFormValues;
interface ProductSaveRequest {
	name: string;
	description?: string;
	categoryId?: string;
	price?: number;
	tags?: string[];
	attachmentIds?: string[];
}
interface ProductCreateRequest extends ProductSaveRequest {}
interface ProductListResponse {
	items: Product[];
	total: number;
}
type ProductPage = ProductListResponse;
interface ProductTreeResponse {
	categoryNodes: ProductCategoryNode[];
}

type OrderStatus = "pending" | "paid" | "shipped" | "completed" | "cancelled";
type OrderStatusCode = "P" | "C" | "D";
interface OrderLine {
	id: string;
	label: string;
	amount: number;
}
interface OrderLineInput {
	product: Product;
	quantity: number;
}
interface OrderTotal {
	currency: string;
	amount: number;
}
interface Order {
	id: string;
	status: OrderStatus;
	total: number;
	orderedAt: string;
	ownerId: string;
	lines: OrderLine[];
	overdueLineIds: string[];
}
interface OrderRow extends Row {
	status: OrderStatus;
	total: number;
	orderedAt: string;
	dueDate: string;
	isCancelled: boolean;
	isDueSoon: boolean;
}
type StatusLabel = "취소" | "임박" | "진행";
interface OrderView {
	saveLine: (line: OrderLine) => void;
	removeLine: (lineId: string) => void;
}
interface OrderSocket {
	on: (name: "change", listener: (event: {orders: Order[]}) => void) => void;
}
interface OrderFilters {
	status?: OrderStatus;
	keyword?: string;
}
interface OrderDraft {
	productId: string;
	quantity: number;
	memo: string;
}
interface OrderSaveRequest {
	quantity: number;
	memo: string;
}
interface OrderSummary {
	orderAmount: Amount;
	orderCount: number;
	statusDescription: string;
	totalAmount: Amount;
}
interface ResolveRowLabelParams {
	label?: string;
	rowLabel?: string;
}
interface BuildOrderSummaryParams {
	orderSummary: OrderSummary;
	stockCount?: number;
}
interface SummaryMetric {
	id: string;
	label: string;
	value: string | number;
}
interface SummaryStatusGroup {
	id: string;
	title: string;
	description: string;
	total: string;
	rows: SummaryMetric[];
}
interface OrderSummaryContent {
	metrics: SummaryMetric[];
	statusGroups: SummaryStatusGroup[];
	stockCount?: number;
}
interface OrderSummaryItem {
	id: string;
	name: string;
	code: string;
}
interface SummaryRow {
	id: string;
	label: string;
}

type UserRole = "admin" | "staff";
interface UserRecord {
	id: string;
	name: string;
	email: string;
}
interface User extends UserRecord {
	role: UserRole;
	avatarUrl: string;
	nickname?: string;
}
interface UserRow extends Row {
	role: UserRole;
	isActive: boolean;
}
interface UserResponse {
	items: User[];
}
interface UserFormValues {
	name: string;
	email: string;
	role: UserRole;
}
interface Profile {
	id: string;
	displayName: string;
	email: string;
	avatarUrl: string;
}
interface ProfileFormValues {
	displayName: string;
}
interface Session {
	userId: string | null;
}
interface Settings {
	theme: "light" | "dark";
	locale: string;
	supportEmail?: string;
}

interface Amount {
	value: number;
	currency: string;
}
type Tone = "neutral" | "accent" | "positive" | "negative";
interface Row {
	id: string;
	name: string;
}
type RowAction = "edit" | "view";
declare const row_action: {readonly edit: "edit"; readonly view: "view"};
interface Draft {
	title: string;
}
interface PageRequest {
	page: number;
	size: number;
}
interface GeneratedExportRequest {
	format: "csv" | "xlsx";
	requestedAt: string;
}
interface ChartPoint {
	x: number;
	y: number;
}
interface ChartSeries {
	id: string;
	role: string;
	points: ChartPoint[];
	colorToken?: string;
}
interface ChartInstance {
	resize(): void;
	dispose(): void;
	setOption(option: unknown): void;
}
interface TableColumn {
	id: string;
	label: string;
}
interface Capabilities {
	capabilities: string[];
}

declare class MissingEnvironmentValueError extends Error {
	constructor(name: string);
}
declare class NoActiveProductError extends Error {}
declare class NotLoggedInError extends Error {}

declare const api_base_url: string;
declare const pagination_default_page: number;
declare const pagination_default_page_size: number;
declare const date_format: string;
declare const empty_display_text: string;
declare const order_memo_limit: number;
declare const product_tag_limit: number;
declare const query_retry_count: number;
declare const support_email_default: string;
declare const tick_count: number;
declare const token_expiry_hours: number;
declare const pricing_default_currency: string;
declare const locale_supported_values: readonly string[];
declare const editable_order_statuses: readonly OrderStatus[];
declare const orderCountByStatus: Map<OrderStatus, number>;
declare const product_list: Product[];
declare const productColumns: TableColumn[];

type Theme = "light" | "dark";
interface ErrorFallbackProps {
	error: Error;
	resetErrorBoundary: () => void;
}
interface TreeItem {
	id: string;
	name: string;
	children: TreeItem[];
}
interface TableSort {
	columnId: string;
	direction: "asc" | "desc";
}
interface DailyCount {
	date: string;
	count: number;
}
type ChartOption = Record<string, unknown>;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: "primary" | "secondary";
}
declare const Button: (props: ButtonProps) => ReactElement;
declare const Chart: {
	Toolbar: (props: {variant: string}) => ReactElement;
};
interface CollapseProps {
	className?: string;
	variant?: "default" | "compact";
	title?: string;
	children?: ReactNode;
}
declare const Collapse: (props: CollapseProps) => ReactElement;
declare const Empty: (props: {description: string}) => ReactElement;
interface ErrorBoundaryProps {
	fallback?: ReactNode;
	fallbackRender?: (props: ErrorFallbackProps) => ReactNode;
	onReset?: () => void;
	resetKeys?: readonly unknown[];
	children?: ReactNode;
}
declare const ErrorBoundary: (props: ErrorBoundaryProps) => ReactElement;
declare const FilterIcon: () => ReactElement;
declare const InlineErrorState: (props: {retryLabel?: string; onRetry?: () => void}) => ReactElement;
interface LineChartProps {
	title: string;
	points: ChartPoint[];
}
declare const LineChart: (props: LineChartProps) => ReactElement;
declare const LineChartSkeleton: () => ReactElement;
declare const List: (props: {rows: readonly Row[]}) => ReactElement;
interface ModalProps {
	title: string;
	isOpen: boolean;
	onClose: () => void;
	children?: ReactNode;
}
declare const Modal: (props: ModalProps) => ReactElement;
declare const NiceModal: {
	create: <TProps>(component: (props: TProps) => ReactElement) => (props: TProps) => ReactElement;
};
declare const useModal: () => {visible: boolean; hide: () => Promise<unknown>};
declare const Pagination: () => ReactElement;
declare const RecommendationSkeleton: () => ReactElement;
declare const ScreenErrorState: () => ReactElement;
declare const ScreenSkeleton: () => ReactElement;
interface SearchInputProps {
	value?: string;
	label?: string;
	onChange?: (value: string) => void;
}
declare const SearchInput: (props: SearchInputProps) => ReactElement;
declare const ShareLinkButton: (props: {href: string}) => ReactElement;
declare const Spinner: () => ReactElement;
interface TableProps<TRow extends Row = Row> {
	rows: readonly TRow[];
	columns?: TableColumn[];
	onRowSelect?: (rows: TRow[]) => void;
	onSave?: (formValues: ProductFormValues) => void;
}
declare const Table: <TRow extends Row>(props: TableProps<TRow>) => ReactElement;
interface TabsProps {
	children?: ReactNode;
}
declare const Tabs: (props: TabsProps) => ReactElement;
interface TreeProps {
	items?: TreeItem[];
	expandedItems?: string[];
	onExpandedItemsChange?: (itemIds: string[]) => void;
	selectedItems?: string | null;
	onSelectedItemsChange?: (itemId: string | null) => void;
}
declare const Tree: (props: TreeProps) => ReactElement;
interface PanelPartProps {
	children?: ReactNode;
}

declare const AppNavigation: () => ReactElement;
interface ChartCardProps {
	className?: string;
	variant?: "default" | "compact" | "muted";
	option?: ChartOption;
	dailyCounts: DailyCount[];
}
declare const ChartCard: (props: ChartCardProps) => ReactElement;
declare const OrderTableChildRow: (props: {row: OrderRow}) => ReactElement;
declare const OrderTableHeader: (props: {sort: TableSort}) => ReactElement;
declare const OrderTableRow: (props: {row: OrderRow}) => ReactElement;
declare const ProductBrowseActions: () => ReactElement;
declare const ProductEditActions: () => ReactElement;
declare const ProductSearchField: () => ReactElement;
declare const ProductMemoForm: (props: {productId: string}) => ReactElement;
interface ProductMemoModalProps {
	productId: string;
	onClose: () => void;
}
interface ProductStatusBadgeProps {
	children?: ReactNode;
}
interface ProductTableProps {
	children?: ReactNode;
}
interface ProfileDialogPartProps {
	children?: ReactNode;
}
interface ProfileDialogContextValue {
	isBodyOpen: boolean;
	toggleBody: () => void;
}
declare const ProfileDialogContext: Context<ProfileDialogContextValue | null>;
declare const ProfileDialog: {
	Root: (props: ProfileDialogPartProps) => ReactElement;
	Header: (props: ProfileDialogPartProps) => ReactElement;
	Body: (props: ProfileDialogPartProps) => ReactElement;
};
declare const ProfileSummary: (props: {profile: Profile}) => ReactElement;
interface UserCardProps {
	user: User;
	theme?: Theme;
	label?: string;
	onSave?: () => void;
}

declare const LegacyDatePicker: (props: {value: string; onChange: (value: string) => void}) => ReactElement;
interface MediaUploadPanelProps {
	files: File[];
}
declare const OrderFilterFields: () => ReactElement;
declare const OrderFilterPanel: () => ReactElement;
declare const OrderListSection: () => ReactElement;
interface OrderDetailModalProps {
	orderId: string;
}
declare const OrderDetailSection: (props: OrderDetailModalProps) => ReactElement;
declare const ProductBulkActionBar: (props: {selectedRows?: ProductRow[]; label?: string}) => ReactElement;
declare const ProductCreateForm: () => ReactElement;
declare const ProductDetailChartSection: () => ReactElement;
declare const ProductFilterBar: (props: {
	keyword?: string;
	categoryId?: string;
	onKeywordChange?: Dispatch<string>;
	onCategoryIdChange?: Dispatch<string | undefined>;
}) => ReactElement;
declare const ProductList: () => ReactElement;
declare const ProductListSection: () => ReactElement;
declare const ProductListSkeleton: () => ReactElement;
interface ProductPanelProps {
	isVisible: boolean;
	children?: ReactNode;
}
declare const ProductRecommendationSection: () => ReactElement;
declare const ProductListRow: (props: {product: Product}) => ReactElement;
declare const ProductListRowDivider: () => ReactElement;
interface ProductListRowsProps {
	products: Product[];
}
interface ProductListTableProps {
	rows: ProductRow[];
	editHrefBase?: string;
}
declare const ProductListTable: (props: ProductListTableProps) => ReactElement;
interface ProductTableSectionProps {
	heading?: ReactNode;
	title?: string;
	children?: ReactNode;
}
declare const ProductTableSection: (props: ProductTableSectionProps) => ReactElement;
declare const ProductTreeSection: () => ReactElement;
declare const DeleteProductButton: (props: {productId: string}) => ReactElement;

type UseSuspenseQueryResult<TData> = import("@tanstack/react-query").UseSuspenseQueryResult<TData>;
type UseQueryResult<TData> = import("@tanstack/react-query").UseQueryResult<TData>;
type UseMutationResult<TData, TVariables> = import("@tanstack/react-query").UseMutationResult<TData, Error, TVariables>;
type NavigateFunction = import("react-router").NavigateFunction;
type Dispatch<T> = import("react").Dispatch<import("react").SetStateAction<T>>;
interface ApiResponse<T> {
	data: T;
}
type ProductListResponseDTO = ApiResponse<ProductListResponse>;
interface ApiQueryOptions<TResponse, TData> {
	query?: {
		select?: (response: ApiResponse<TResponse>) => TData;
	};
}
interface ApiMutationOptions<TData, TVariables> {
	mutation?: Pick<
		import("@tanstack/react-query").UseMutationOptions<TData, Error, TVariables>,
		"onSuccess" | "onError" | "onSettled"
	>;
}
interface ApiClient {
	get<T = unknown>(url: string, config?: {params?: unknown}): Promise<T>;
	post<T = unknown>(url: string, body?: unknown): Promise<T>;
}
declare const createClient: (options: {baseUrl?: string; timeoutMs?: number}) => ApiClient;
declare const client: ApiClient;
declare const queryClient: import("@tanstack/react-query").QueryClient;
declare const productListQueryKey: () => readonly unknown[];
declare const productSummaryQueryKey: () => readonly unknown[];
declare const productListQueryOptions: () => ExampleQueryOptions<ProductListResponse>;
declare const productSearchQueryOptions: () => ExampleQueryOptions<{rows?: ProductRow[]}>;
declare const categoryListQueryOptions: () => ExampleQueryOptions<{categories: ProductCategory[]}>;
declare const productDetailSummaryQueryOptions: (productId: string) => ExampleQueryOptions<ProductSummary>;
declare const useProductListSuspense: <TData = ProductListResponse>(
	params?: {page?: number; keyword?: string},
	options?: ApiQueryOptions<ProductListResponse, TData>,
) => UseSuspenseQueryResult<TData>;
declare const useGetProductListSuspense: typeof useProductListSuspense;
declare const useProductTreeSuspense: <TData = ProductTreeResponse>(
	params?: Record<string, never>,
	options?: ApiQueryOptions<ProductTreeResponse, TData>,
) => UseSuspenseQueryResult<TData>;
declare const useUserGetItemSuspense: () => UseSuspenseQueryResult<User>;
declare const useGetOrderListSuspense: () => UseSuspenseQueryResult<{items: OrderRow[]}>;
declare const useGetUnpaidOrderCount: () => UseQueryResult<{count: number}>;
declare const useProductQuery: (options: {client: ApiClient; pageSize: number}) => UseQueryResult<ProductListResponse>;
declare const useOrderQuery: (options: {pageSize: number}) => UseQueryResult<OrderRow[]>;
declare const useProductSave: (
	options?: ApiMutationOptions<Product, {data: ProductSaveRequest}>,
) => UseMutationResult<Product, {data: ProductSaveRequest}>;
declare const useProductCreate: (
	options?: ApiMutationOptions<Product, {data: ProductCreateRequest}>,
) => UseMutationResult<Product, {data: ProductCreateRequest}>;
declare const useProductRemove: (
	options?: ApiMutationOptions<void, {params: {productId: string}}>,
) => UseMutationResult<void, {params: {productId: string}}>;
declare const useMediaSave: (
	options?: ApiMutationOptions<void, {data: unknown}>,
) => UseMutationResult<void, {data: unknown}>;
interface PermissionStore {
	canEditProduct: boolean | undefined;
	setCanEditProduct: (value: boolean) => void;
}
declare const usePermissionStore: {
	(): PermissionStore;
	<T>(selector: (state: PermissionStore) => T): T;
};
interface ThemeStore {
	theme: Theme;
	setTheme: (theme: Theme) => void;
}
declare const useThemeStore: () => ThemeStore;
interface FormHandle<T> {
	values: T;
}
declare const useForm: <T>() => FormHandle<T>;
declare const navigate: NavigateFunction;

interface ProductFilter {
	status: ProductStatusFilter;
	keyword: string;
}
interface SearchIndex {
	search(keyword: string): Product[];
}
declare const fetchProducts: (params: {pageSize: number}) => Promise<ProductListResponse>;
declare const isProductFilter: (value: unknown) => value is ProductFilter;
declare const parseStoredProductFilter: (raw: string | null) => ProductFilter | undefined;
declare const matchRow: (row: Row, keyword: string) => boolean;
declare const mountChart: (container: HTMLElement) => ChartInstance;
declare const notify: (userId: string) => void;
declare const reportEmptySearch: (keyword: string) => void;
declare const saveRecord: (draft: Draft) => Promise<Draft>;
declare const saveProduct: (request: ProductSaveRequest & {attachments?: string[]}) => Promise<Product>;
declare const uploadAttachments: (files: File[]) => Promise<string[]>;
declare const subscribeToProductChanges: {
	(productIds: string[]): () => void;
	(productId: string, onChange: (change: ProductChange) => void): () => void;
};
declare const subscribeToUserJoined: (onJoined: (userId: string) => void) => () => void;
declare const buildChartPoint: (count: DailyCount) => ChartPoint;
declare const buildProductRows: (response: ProductListResponseDTO) => ProductRow[];
declare const buildSearchIndex: (products: Product[]) => SearchIndex;
declare const formatSubmitErrorMessage: (error: unknown) => string;
declare const buildTableColumns: (columns: TableColumn[]) => TableColumn[];
declare const formatTickTime: (index: number) => string;
declare const buildTreeItem: (node: ProductCategoryNode) => TreeItem;
declare const toggleSelection: (id?: string) => void;
declare const buildProductCreateRequest: (values: ProductFormValues) => ProductCreateRequest;
declare const buildProductSaveRequest: (values: ProductFormValues, attachmentIds?: string[]) => ProductSaveRequest;
declare const getSeriesColorToken: (role: string, index: number) => string;
declare const formatAmount: (amount: Amount) => string;
declare const formatPercent: (rate: number | null) => string;
declare const formatSignedPercent: (value: number) => string;
declare const handleListItemClick: (productId: string) => MouseEventHandler<HTMLButtonElement>;
declare const handleDatePickerChange: (value: string) => void;
declare const handleFilterToggleClick: MouseEventHandler<HTMLButtonElement>;
declare const setPage: Dispatch<number>;
declare const setProductNameError: Dispatch<string>;
declare const setSelectedCategoryId: Dispatch<string>;
declare const setSelectedUserIds: Dispatch<string[]>;
declare const setStatusFilter: Dispatch<ProductStatusFilter>;
declare const setSubmitErrorMessage: Dispatch<string | null>;
declare const setVisibleRowCount: Dispatch<number>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 본문만 있는 예제의 외부 값
//
// @desc  컴포넌트나 함수의 본문만 표시하는 예제에 외부에서 전달되는 값입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface FragmentProps {
	columns: TableColumn[];
	formValues: ProductFormValues;
	isSaved: boolean;
	isSelected: boolean;
	keyword: string;
	listTitleRef: RefObject<HTMLHeadingElement | null>;
	onChange: (change: ProductChange) => void;
	onKeywordChange: ChangeEventHandler<HTMLInputElement>;
	onProductNameChange: ChangeEventHandler<HTMLInputElement>;
	onProductNameSubmit: (productName: string) => void;
	productId: string;
	productName: string;
	productNameError?: string;
	products: Product[];
	totalCount: number;
	variant: "fill" | "outline" | "default";
	view: "chart" | "table";
}
declare const props: FragmentProps;
declare const dialogRef: RefObject<HTMLDialogElement | null>;
declare const productNameInputRef: RefObject<HTMLInputElement | null>;
declare const productNameInputId: string;
declare const productNameErrorId: string;
declare const productName: string;
declare const amount: Amount;
declare const points: ChartPoint[];
declare const seriesItems: ChartSeries[];
declare const summary: ProductSummary;
declare const summaryText: string;
declare const dailyCounts: DailyCount[];
declare const responseProductSearch: ApiResponse<{rows?: ProductRow[]}>;
declare const productSummary: {averageRate: string};
declare const product: Product;
declare const archivedProducts: Product[];
declare const selectedProduct: Product | null;
declare const productId: string;
declare const order: Order;
declare const rows: OrderRow[];
declare const expandedRows: OrderRow[];
declare const sort: TableSort;
declare const user: User;
declare const users: User[];
declare const session: Session;
declare const settings: Settings;
declare const formValues: ProductFormValues;
declare const query: {pageSize?: number};
declare const urlParsers: {
	keyword: ReturnType<typeof parseAsString.withDefault>;
	categoryId: ReturnType<typeof parseAsString.withDefault>;
	page: ReturnType<typeof parseAsInteger.withDefault>;
};
declare const urlParams: {keyword: string; categoryId: string; page: number};
declare const keyword: string;
declare const deferredKeyword: string;
declare const value: string;
declare const tone: Tone;
declare const variant: string;
declare const target: URL;
declare const requestUrl: URL;
declare const issuedAt: string;
declare const today: string;
declare const rawKey: string;
declare const savedFilter: ProductFilter;
declare const selectedLocale: string;
declare const rowOffset: number;
declare const pageCount: number;
declare const draftFiles: File[];
declare const isActive: boolean;
declare const isCritical: boolean;
declare const isDense: boolean;
declare const isDisabled: boolean;
declare const isSelected: boolean;
declare const ownerId: string;
declare const ownerIds: string[];
declare const allowedProductIds: string[];
declare const watchedProductIds: string[];
declare const canInviteMembers: boolean;
declare const canManageItems: boolean;
declare const response: ApiResponse<ProductListResponse>;
declare const responseDateTime: string;
declare const responseProductListSuspense: UseSuspenseQueryResult<ProductListResponse>;
declare const responseProductSearchSuspense: UseSuspenseQueryResult<ProductListResponse>;
declare const responseProductSummarySuspense: UseSuspenseQueryResult<ProductSummary>;
declare const responseAccessBootstrapSuspense: UseSuspenseQueryResult<Capabilities>;
declare const responseTableColumnsSuspense: UseSuspenseQueryResult<{columns: TableColumn[]}>;
declare const responseOrderSummarySuspense: UseSuspenseQueryResult<{rows: OrderRow[]; filters: OrderFilters}>;
declare const mutationProductSave: UseMutationResult<Product, {data: ProductSaveRequest}>;
declare const mutationProductRemove: UseMutationResult<void, {params: {productId: string}}>;
declare const mutationAttachmentUpload: UseMutationResult<{attachmentIds: string[]}, {files: File[]}>;

type ExampleQueryOptions<T> = {queryKey: readonly unknown[]; queryFn: () => Promise<T>};
declare const products: Product[];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 전역 타입의 별칭
//
// @constraint  모듈 안에서는 같은 이름의 전역 타입이 가려지므로, 별칭을 거쳐 다시 내보냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
type ButtonPropsShape = ButtonProps;
type ChartSeriesShape = ChartSeries;
type PanelPartComponent = (props: PanelPartProps) => ReactElement;
type ProfileDialogPartComponent = (props: ProfileDialogPartProps) => ReactElement;
type LineChartComponent = (props: LineChartProps) => ReactElement;
type TabsComponent = (props: TabsProps) => ReactElement;
type ProductTableSectionComponent = (props: ProductTableSectionProps) => ReactElement;
declare module "@/component/ui/button/button" {
	export type ButtonProps = ButtonPropsShape;
	export const Button: (props: ButtonPropsShape) => ReactElement;
}
declare module "@/component/ui/line-chart/_constant/series" {
	export const chart_series_line: {readonly id: "line"; readonly role: "line"};
}
declare module "@/component/ui/line-chart/_type/chart-series" {
	export type ChartSeries = ChartSeriesShape;
}
declare module "@/component/ui/line-chart/line-chart" {
	export const LineChart: LineChartComponent;
}
declare module "@/component/ui/panel/panel-body" {
	export const PanelBody: PanelPartComponent;
}
declare module "@/component/ui/panel/panel-footer" {
	export const PanelFooter: PanelPartComponent;
}
declare module "@/component/ui/panel/panel-header" {
	export const PanelHeader: PanelPartComponent;
}
declare module "@/component/ui/panel/panel-root" {
	export const PanelRoot: PanelPartComponent;
}
declare module "@/component/ui/panel/panel" {
	export const Panel: {
		Root: PanelPartComponent;
		Header: PanelPartComponent;
		Body: PanelPartComponent;
		Footer: PanelPartComponent;
	};
}
declare module "@/component/ui/tabs/tabs" {
	export const Tabs: TabsComponent;
}
declare module "@/component/widget/order-table/order-table" {
	export const OrderTable: (props: {rows: readonly OrderRow[]}) => ReactElement;
}
declare module "@/component/widget/product-table/product-table" {
	export const ProductTable: (props: ProductTableProps) => ReactElement;
}
declare module "@/component/widget/product-toolbar/product-toolbar" {
	export const ProductToolbar: (props: {children?: ReactNode}) => ReactElement;
}
declare module "@/component/widget/profile-dialog/profile-dialog-body" {
	export const ProfileDialogBody: ProfileDialogPartComponent;
}
declare module "@/component/widget/profile-dialog/profile-dialog-header" {
	export const ProfileDialogHeader: ProfileDialogPartComponent;
}
declare module "@/component/widget/profile-dialog/profile-dialog-root" {
	export const ProfileDialogRoot: ProfileDialogPartComponent;
}
declare module "@/config/env" {
	export const env_api_base_url: string;
	export const env_database_url: string;
	export const env_mail_url: string;
	export const env_port: number;
}
declare module "@/constant/pagination" {
	export const pagination_default_page_size: number;
}
declare module "@/constant/retry" {
	export const retry_max_attempts: number;
}
declare module "@/page/(main)/orders/orders-page" {
	export const OrdersPage: () => ReactElement;
}
declare module "@/page/(main)/main-frame" {
	export const MainFrame: () => ReactElement;
}
declare module "@/page/(main)/products/products-page" {
	export const ProductsPage: () => ReactElement;
}
declare module "@/page/root-frame" {
	export const RootFrame: () => ReactElement;
}
declare module "@/page/product-detail/_function/get-product-summary" {
	export const getProductSummary: (response: ApiResponse<ProductSummary>) => ProductSummary;
}
declare module "@/page/(main)/product-detail/product-detail-page" {
	export const ProductDetailPage: () => ReactElement;
}
declare module "@/page/product-detail/review-section" {
	export const ReviewSection: () => ReactElement;
}
declare module "@/page/product-detail/product-table-section" {
	export const ProductTableSection: ProductTableSectionComponent;
}
declare module "@/page/profile/_function/build-profile-save-request" {
	export const buildProfileSaveRequest: (values: ProfileFormValues) => {displayName: string};
}
declare module "@/type/user-profile" {
	export type UserProfile = Profile;
}
declare module "@/util/date/format-display-date" {
	export const formatDisplayDate: (value: string) => string;
}

declare module "@/util/number/format-quantity" {
	export const formatQuantity: (value: number | null) => string;
}
declare module "@/util/order/format-order-count" {
	export const formatOrderCount: (count: number) => string;
}
declare module "@/util/request/retry-request" {
	export const retryRequest: <T>(request: () => Promise<T>) => Promise<T>;
}
declare module "@/util/date/normalize-date-range" {
	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 정규화할 날짜의 범위
	//
	// startDate  정규화하기 전에는 빈 문자열일 수 있습니다.
	// endDate    정규화하기 전에는 빈 문자열일 수 있습니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	export interface DateRange {
		startDate: string;
		endDate: string;
	}
	export const normalizeDateRange: (range: DateRange) => DateRange;
}
declare module "@/service/orders" {
	export interface OrderDto {
		id: string;
		quantity: number;
		status: "open" | "closed";
	}
	export const getOrder: (id: string) => Promise<OrderDto>;
}
declare module "@/page/orders/_function/build-order-row" {
	export interface OrderRow {
		id: string;
		quantityLabel: string;
	}
	export const buildOrderRow: (order: import("@/service/orders").OrderDto) => OrderRow;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// Kubb 생성 파일의 선언
//
// @constraint  생성 파일의 형식만 옮긴 선언이며, 실제 프로젝트에서는 Kubb로 생성된 이름과 시그니처를 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@/service/__kubb/type/order-dto" {
	export type OrderDto = import("@/service/orders").OrderDto;
}
declare module "@/service/__kubb/type/orders/get-orders" {
	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 주문 목록의 응답
	//
	// items  조회한 페이지의 주문입니다.
	// total  모든 페이지를 합친 주문의 수입니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	export interface GetOrdersStatus200 {
		items: import("@/service/__kubb/type/order-dto").OrderDto[];
		total: number;
		page: number;
		updatedAt: string;
	}

	export interface GetOrdersStatus500 {
		message: string;
	}
}
declare module "@/service/__kubb/mock/order-dto" {
	export const createOrderDto: (data?: Partial<import("@/service/__kubb/type/order-dto").OrderDto>) => import("@/service/__kubb/type/order-dto").OrderDto;
}
declare module "@/service/__kubb/mock/orders/get-orders" {
	export const createGetOrdersStatus200: (data?: Partial<import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200>) => import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200;
	export const createGetOrdersStatus500: (data?: Partial<import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus500>) => import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus500;
}
declare module "@/service/__kubb/msw/orders/get-orders-handler" {
	export const getOrdersHandler: (data?: import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200 | import("msw").HttpResponseResolver) => import("msw").RequestHandler;
	export const getOrdersHandlerResponse200: (data: import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200) => Response;
	export const getOrdersHandlerResponse500: (data: import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus500) => Response;
}
declare module "@/service/__kubb/msw/handlers" {
	export const handlers: import("msw").RequestHandler[];
}
declare module "@/service/mock/make-orders" {
	export const makeOrders: typeof import("./testing/examples/network-compose-generated-contracts-through-owned-builders/02-correct-1").makeOrders;
}
declare module "@/service/__kubb/mock/coupons/get-coupons" {
	export const createGetCouponsStatus200: (data?: Partial<import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200>) => import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200;
}
declare module "@/service/__kubb/msw/coupons/get-coupons-handler" {
	export const getCouponsHandler: (data?: import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200 | import("msw").HttpResponseResolver) => import("msw").RequestHandler;
}
declare module "@/service/mock/make-coupons" {
	export const makeCoupons: () => import("@/service/__kubb/type/orders/get-orders").GetOrdersStatus200;
}
declare module "@/service/msw/orders/get-orders" {
	export const getOrdersMockHandler: typeof import("./testing/examples/network-compose-generated-contracts-through-owned-builders/02-correct-2").getOrdersMockHandler;
}
declare module "@/service/msw/handlers" {
	export const mockHandlers: typeof import("./testing/examples/network-compose-generated-contracts-through-owned-builders/02-correct-3").mockHandlers;
}
declare module "@/service/msw/_constant/mock" {
	export const mock_unhandled_api_prefix: typeof import("./testing/examples/network-detect-unhandled-api-requests/03-correct-1").mock_unhandled_api_prefix;
}
declare module "@test/_fixture/create-mock-route" {
	export const createMockRoute: typeof import("./testing/examples/network-share-handlers-across-browser-and-node/03-correct").createMockRoute;
}
declare module "@test/_fixture/orders" {
	export const orderRow: typeof import("./testing/examples/playwright-keep-one-subject-per-support-file/04-correct-1").orderRow;
	export const statusFilter: typeof import("./testing/examples/playwright-keep-one-subject-per-support-file/04-correct-1").statusFilter;
}
declare module "@test/_fixture/scenario" {
	export const Given: typeof import("./testing/examples/case-provide-stage-functions-for-each-runner/01-correct").Given;
	export const When: typeof import("./testing/examples/case-provide-stage-functions-for-each-runner/01-correct").When;
	export const Then: typeof import("./testing/examples/case-provide-stage-functions-for-each-runner/01-correct").Then;
}
declare module "@test/_fixture/test" {
	export const test: typeof import("./testing/examples/network-share-handlers-across-browser-and-node/04-correct").test;
	export const expect: typeof import("@playwright/test").expect;
}
declare module "@/app-providers" {
	export const AppProviders: (props: {children: ReactNode}) => ReactElement;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제가 정본인 모듈의 선언
//
// @constraint  규칙의 Correct 예제가 정본인 파일은 그 예제의 타입으로 연결합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@/database/database" {
	export type Database = import("./server/examples/service-open-transactions-only-in-services/02-correct-2").Database;
	export type Transaction = import("./server/examples/service-open-transactions-only-in-services/02-correct-2").Transaction;
}
declare module "@/database/create-database" {
	export const createDatabase: (url: string) => import("@/database/database").Database;
}
declare module "@/database/table/stock.table" {
	export const stockTable: typeof import("./server/examples/database-guard-invariants-with-constraints/03-correct-1").stockTable;
}
declare module "@/database/table/order.table" {
	export const orderTable: typeof import("./server/examples/database-guard-invariants-with-constraints/03-correct-2").orderTable;
}
declare module "@/database/table/user.table" {
	export interface UserRow {
		id: string;
	}
	export const userTable: {id: import("drizzle-orm/pg-core").AnyPgColumn};
}
declare module "@/database/table/restock-alert.table" {
	export const restockAlertTable: typeof import("./server/examples/database-guard-invariants-with-constraints/02-correct-3").restockAlertTable;
}
declare module "@/database/_sql/build-sale-condition" {
	export const buildSaleCondition: typeof import("./server/examples/database-collect-sql-fragments-in-one-folder/02-correct-1").buildSaleCondition;
}
declare module "@/constant/http-status" {
	export const http_status: {
		readonly ok: 200;
		readonly created: 201;
		readonly no_content: 204;
		readonly bad_request: 400;
		readonly unauthorized: 401;
		readonly forbidden: 403;
		readonly not_found: 404;
		readonly conflict: 409;
		readonly unsupported_media_type: 415;
		readonly internal_server_error: 500;
	};
}
declare module "@/http/_type/access" {
	export type Access = "public" | "member" | "admin";
}
declare module "@/http/_type/api-env" {
	export interface ApiEnv {
		Variables: {actor: import("@/module/session/_type/actor").Actor | undefined};
	}
}
declare module "@/http/_type/api-error-code" {
	export type ApiErrorCode = keyof typeof import("./server/examples/route-answer-errors-in-one-shape/04-correct-3").api_error_statuses;
}
declare module "@/http/_constant/api-error" {
	export const api_error_statuses: typeof import("./server/examples/route-answer-errors-in-one-shape/04-correct-3").api_error_statuses;
	export const api_error_summaries: typeof import("./server/examples/route-answer-errors-in-one-shape/04-correct-3").api_error_summaries;
}
declare module "@/http/api-error.schema" {
	export interface ApiErrorBody {
		code: string;
		values?: Record<string, string | number>;
	}
	export const apiErrorSchema: import("@hono/zod-openapi").z.ZodType<ApiErrorBody>;
}
declare module "@/http/build-api-error" {
	export const buildApiError: (code: import("@/http/_type/api-error-code").ApiErrorCode, values?: Record<string, string | number>) => import("@/http/api-error.schema").ApiErrorBody;
}
declare module "@/http/build-error-content" {
	export const buildErrorContent: typeof import("./server/examples/route-answer-errors-in-one-shape/04-correct-4").buildErrorContent;
}
declare module "@/http/answer-refusal" {
	export const answerRefusal: typeof import("./server/examples/route-answer-errors-in-one-shape/04-correct-2").answerRefusal;
}
declare module "@/http/get-actor" {
	export const getActor: (context: import("hono").Context<import("@/http/_type/api-env").ApiEnv>) => import("@/module/session/_type/actor").Actor;
}
declare module "@/http/read-session" {
	export const readSession: (database: import("@/database/database").Database) => import("hono").MiddlewareHandler<import("@/http/_type/api-env").ApiEnv>;
}
declare module "@/http/create-api-router" {
	export const createApiRouter: typeof import("./server/examples/route-answer-errors-in-one-shape/02-correct-1").createApiRouter;
}
declare module "@/http/create-api-route" {
	export const createApiRoute: typeof import("./server/examples/route-declare-access-on-every-operation/02-correct-2").createApiRoute;
}
declare module "@/http/require-access" {
	export const requireAccess: typeof import("./server/examples/route-declare-access-on-every-operation/02-correct-3").requireAccess;
}
declare module "@/http/require-body-type" {
	export const requireBodyType: typeof import("./server/examples/route-validate-requests-with-schemas/06-correct-2").requireBodyType;
}
declare module "@/module/session/_type/actor" {
	export interface Actor {
		id: string;
		email: string;
		role: "member" | "admin";
	}
}
declare module "@/module/session/session.route" {
	export const createSessionRoute: (database: import("@/database/database").Database) => ReturnType<typeof import("@/http/create-api-router").createApiRouter>;
}
declare module "@/module/session/_service/expire-idle-sessions" {
	export const expireIdleSessions: (database: import("@/database/database").Database, params: {now: Date}) => Promise<void>;
}
declare module "@/module/mail/_type/mail-sender" {
	export type Mail = import("./server/examples/layer-create-long-lived-objects-at-the-entry/02-correct-2").Mail;
	export type MailSender = import("./server/examples/layer-create-long-lived-objects-at-the-entry/02-correct-2").MailSender;
}
declare module "@/module/mail/_service/create-mail-sender" {
	export const createMailSender: typeof import("./server/examples/layer-create-long-lived-objects-at-the-entry/02-correct-1").createMailSender;
}
declare module "@/module/log/_service/log-error" {
	export const logError: typeof import("./server/examples/entry-log-failures-once-at-the-edge/02-correct-2").logError;
}
declare module "@/module/file/_type/file-store" {
	export interface FileStore {
		save: (file: Blob) => Promise<string>;
	}
}
declare module "@/module/user/_type/user" {
	export interface User {
		id: string;
		name: string;
		role: "member" | "admin";
		passwordHash: string;
	}
}
declare module "@/module/user/_query/find-user" {
	export const findUser: (database: import("@/database/database").Database, id: string) => Promise<import("@/module/user/_type/user").User | undefined>;
}
declare module "@/module/user/user.schema" {
	export type UserResponse = Omit<import("@/module/user/_type/user").User, "passwordHash">;
}
declare module "@/module/inquiry/_function/validate-inquiry-request" {
	export const validateInquiryRequest: typeof import("./server/examples/route-keep-handlers-to-http/04-correct-3").validateInquiryRequest;
}
declare module "@/module/inquiry/_query/save-inquiry" {
	export const saveInquiry: (database: import("@/database/database").Database, inquiry: {customerId: string; writerId: string; text: string; sentAt: Date}) => Promise<void>;
}
declare module "@/module/gift/_query/save-gift" {
	export const saveGift: (database: import("@/database/database").Database, gift: {orderId: string; receiverId: string}) => Promise<void>;
}
declare module "@/module/gift/_query/count-gifts" {
	export const countGifts: (database: import("@/database/database").Database, params: {receiverId: string}) => Promise<number>;
}
declare module "@/module/coupon/_constant/coupon" {
	export const coupon_code_length_max: number;
}
declare module "@/module/coupon/_type/coupon" {
	export interface Coupon {
		code: string;
		discount: number;
		minimumTotal: number;
		expiresAt: Date;
		redeemedAt: Date | null;
	}
}
declare module "@/module/coupon/_query/lock-coupon" {
	export const lockCoupon: (transaction: import("@/database/database").Transaction, code: string) => Promise<import("@/module/coupon/_type/coupon").Coupon | undefined>;
}
declare module "@/module/coupon/_query/save-coupon-redemption" {
	export const saveCouponRedemption: (database: import("@/database/database").Database, params: {code: string; redeemedAt: Date}) => Promise<void>;
}
declare module "@/module/coupon/_query/save-coupon-expiry" {
	export const saveCouponExpiry: (database: import("@/database/database").Database, params: {code: string; expiresAt: Date}) => Promise<import("@/module/coupon/_type/coupon").Coupon | undefined>;
}
declare module "@/module/coupon/_function/validate-coupon-redemption" {
	export const validateCouponRedemption: typeof import("./server/examples/layer-keep-judgments-in-pure-functions/02-correct-2").validateCouponRedemption;
}
declare module "@/module/coupon/_service/redeem-coupon" {
	export const redeemCoupon: typeof import("./server/examples/layer-keep-judgments-in-pure-functions/02-correct-1").redeemCoupon;
}
declare module "@/module/coupon/_service/end-coupon" {
	export const endCoupon: typeof import("./server/examples/service-take-the-database-first-and-now-in-params/02-correct").endCoupon;
}
declare module "@/module/coupon/coupon.route" {
	export const createCouponRoute: typeof import("./server/examples/route-declare-access-on-every-operation/02-correct-1").createCouponRoute;
}
declare module "@/module/stock/_query/save-stock-change" {
	export const saveStockChange: typeof import("./server/examples/database-write-tables-from-the-owner-module/02-correct-2").saveStockChange;
}
declare module "@/module/stock/_constant/stock" {
	export const product_id_length_max: number;
}
declare module "@/module/stock/_query/find-stock" {
	export const findStock: (database: import("@/database/database").Database, productId: string) => Promise<typeof import("@/database/table/stock.table").stockTable.$inferSelect | undefined>;
}
declare module "@/module/stock/_query/lock-stocks" {
	export const lockStocks: typeof import("./server/examples/service-open-transactions-only-in-services/06-correct-2").lockStocks;
}
declare module "@/module/stock/_function/validate-gift-set-packing" {
	export const validateGiftSetPacking: (params: {
		giftSetId: string;
		productIds: string[];
		count: number;
		stocks: (typeof import("@/database/table/stock.table").stockTable.$inferSelect)[];
	}) => {readonly status: "accepted"} | {readonly status: "no_product"} | {readonly status: "not_enough_stock"};
}
declare module "@/module/payment/_type/payment-client" {
	export interface PaymentClient {
		refund: (refund: {orderId: string; amount: number}) => Promise<void>;
	}
}
declare module "@/module/refund/_query/save-refund" {
	export const saveRefund: (database: import("@/database/database").Database, refund: {orderId: string; amount: number; requestedAt: Date}) => Promise<void>;
}
declare module "@/module/refund/_query/load-unsent-refunds" {
	export const loadUnsentRefunds: (database: import("@/database/database").Database) => Promise<{orderId: string; amount: number}[]>;
}
declare module "@/module/refund/_query/save-refund-sent" {
	export const saveRefundSent: (database: import("@/database/database").Database, params: {orderId: string; sentAt: Date}) => Promise<void>;
}
declare module "@/module/stock/_query/save-restock-alert" {
	export const saveRestockAlert: typeof import("./server/examples/database-guard-invariants-with-constraints/02-correct-2").saveRestockAlert;
}
declare module "@/module/order/_constant/order" {
	export const order_quantity_max: number;
}
declare module "@/module/order/_type/order" {
	export type Order = import("./server/examples/layer-import-downward-only/02-correct-1").Order;
}
declare module "@/module/order/order.schema" {
	export interface OrderResponse {
		id: string;
		productId: string;
		quantity: number;
		status: "placed" | "paid" | "canceled";
	}
	export const placeOrderSchema: typeof import("./server/examples/route-validate-requests-with-schemas/02-correct").placeOrderSchema;
	export const orderSchema: import("@hono/zod-openapi").z.ZodType<OrderResponse>;
	export const orderListSchema: import("@hono/zod-openapi").z.ZodType<{orders: Pick<OrderResponse, "id" | "status">[]}>;
}
declare module "@/module/order/_function/validate-order-cancellation" {
	export const validateOrderCancellation: typeof import("./server/examples/layer-divide-by-what-code-depends-on/02-correct-3").validateOrderCancellation;
}
declare module "@/module/order/_function/can-view-order" {
	export const canViewOrder: typeof import("./server/examples/layer-import-downward-only/02-correct-2").canViewOrder;
}
declare module "@/module/order/_function/build-new-order" {
	export const buildNewOrder: (params: {id: string; productId: string; quantity: number; price: number; discount?: number; actor: import("@/module/session/_type/actor").Actor; now: Date}) => import("@/module/order/_type/order").Order;
}
declare module "@/module/order/_query/lock-order" {
	export const lockOrder: typeof import("./server/examples/layer-divide-by-what-code-depends-on/02-correct-4").lockOrder;
}
declare module "@/module/order/_function/validate-order-quantity-change" {
	export const validateOrderQuantityChange: typeof import("./server/examples/service-return-refusals-and-throw-failures/02-correct-2").validateOrderQuantityChange;
}
declare module "@/module/order/_function/validate-order-receipt" {
	export const validateOrderReceipt: (
		order: import("@/module/order/_type/order").Order,
		actor: import("@/module/session/_type/actor").Actor,
	) => {readonly status: "accepted"} | {readonly status: "not_owner"} | {readonly status: "already_canceled"};
}
declare module "@/module/order/_query/find-order" {
	export const findOrder: (database: import("@/database/database").Database, id: string) => Promise<import("@/module/order/_type/order").Order | undefined>;
}
declare module "@/module/order/_query/load-orders" {
	export const loadOrders: (database: import("@/database/database").Database, params: {status?: import("@/module/order/_type/order").Order["status"]; owner: string | undefined}) => Promise<import("@/module/order/_type/order").Order[]>;
}
declare module "@/module/order/_query/save-order" {
	export const saveOrder: typeof import("./server/examples/database-write-tables-from-the-owner-module/02-correct-1").saveOrder;
}
declare module "@/module/order/_query/save-order-cancellation" {
	export const saveOrderCancellation: typeof import("./server/examples/database-keep-queries-free-of-judgment/02-correct").saveOrderCancellation;
}
declare module "@/module/order/_query/save-order-quantity" {
	export const saveOrderQuantity: (database: import("@/database/database").Database, params: {id: string; quantity: number; total: number}) => Promise<void>;
}
declare module "@/module/order/_query/save-order-receipt" {
	export const saveOrderReceipt: (database: import("@/database/database").Database, params: {id: string; receiptKey: string}) => Promise<void>;
}
declare module "@/module/order/_service/send-order-mail" {
	export const sendOrderMail: typeof import("./server/examples/service-keep-outside-calls-out-of-transactions/05-correct").sendOrderMail;
}
declare module "@/module/order/_service/cancel-order" {
	export const cancelOrder: typeof import("./server/examples/layer-divide-by-what-code-depends-on/02-correct-2").cancelOrder;
}
declare module "@/module/order/_service/place-order" {
	export const placeOrder: typeof import("./server/examples/service-finish-one-action-in-one-service/02-correct-1").placeOrder;
}
declare module "@/module/order/order.route" {
	export const createOrderRoute: (database: import("@/database/database").Database, mailSender: import("@/module/mail/_type/mail-sender").MailSender) => ReturnType<typeof import("@/http/create-api-router").createApiRouter>;
}
declare module "@/app" {
	export const createApp: typeof import("./server/examples/entry-assemble-in-app-and-start-in-main/02-correct-1").createApp;
	export type App = ReturnType<typeof createApp>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 데이터베이스의 생성
//
// @desc  테스트마다 migration을 완료한 새 데이터베이스를 연결하며, 테스트가 끝난 후 연결을 닫습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@test/_fixture/create-test-database" {
	export type TestDatabase = import("@/database/database").Database;
	export const createTestDatabase: () => Promise<TestDatabase>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 주문의 저장
//
// @desc  order에 없는 필드를 기본값으로 채워 주문을 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@test/_fixture/save-test-order" {
	export const saveTestOrder: (database: import("@/database/database").Database, order: Pick<import("@/module/order/_type/order").Order, "id" | "status"> & Partial<import("@/module/order/_type/order").Order>) => Promise<void>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 쿠폰의 저장
//
// @desc  기한이 남아 있고 아직 사용하지 않은 쿠폰을 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@test/_fixture/save-test-coupon" {
	export const saveTestCoupon: (database: import("@/database/database").Database, code: string) => Promise<void>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 로그인
//
// @desc  실제 로그인을 요청하며, 이후의 요청에 사용할 cookie 헤더의 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@test/_fixture/sign-in" {
	export const signIn: (app: import("@/app").App, userName: string) => Promise<string>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트용 메일 서버
//
// sent  앱에서 발송한 메일의 목록입니다. 테스트마다 비웁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@test/_fixture/mail-server" {
	export const mailServer: {sent: {to: string; template: string}[]};
}
declare module "@test/_fixture/start-postgres" {
	export const hasDocker: boolean;
	export const startPostgres: () => Promise<{database: import("@/database/database").Database; stop: () => Promise<void>}>;
}
declare module "@/util/date/is-month" {
	export const isMonth: (text: string) => boolean;
}

type Database = import("@/database/database").Database;
type MailSender = import("@/module/mail/_type/mail-sender").MailSender;
type EndCouponParams = Parameters<typeof import("@/module/coupon/_service/end-coupon").endCoupon>[1];
interface ChangeOrderQuantityParams {
	id: string;
	quantity: number;
	actor: import("@/module/session/_type/actor").Actor;
}
type PlaceOrderParams = Parameters<typeof import("@/module/order/_service/place-order").placeOrder>[2];
declare const couponParamSchema: import("@hono/zod-openapi").z.ZodObject<{code: import("@hono/zod-openapi").z.ZodString}>;
declare const orderParamSchema: import("@hono/zod-openapi").z.ZodObject<{id: import("@hono/zod-openapi").z.ZodString}>;
declare const userParamSchema: import("@hono/zod-openapi").z.ZodObject<{id: import("@hono/zod-openapi").z.ZodString}>;
declare const apiErrorSchema: typeof import("@/http/api-error.schema").apiErrorSchema;
declare const placeOrderSchema: typeof import("@/module/order/order.schema").placeOrderSchema;
declare const orderSchema: typeof import("@/module/order/order.schema").orderSchema;
declare const payOrderSchema: typeof import("./server/examples/route-describe-every-field-with-an-example/02-correct").payOrderSchema;
declare const userSchema: import("@hono/zod-openapi").z.ZodType<import("@/module/user/user.schema").UserResponse>;
declare const sendInquirySchema: import("@hono/zod-openapi").z.ZodObject<{
	text: import("@hono/zod-openapi").z.ZodString;
	customerId: import("@hono/zod-openapi").z.ZodOptional<import("@hono/zod-openapi").z.ZodString>;
}>;
declare const sendInquiry: typeof import("./server/examples/route-keep-handlers-to-http/04-correct-2").sendInquiry;
declare const payOrder: (
	database: Database,
	params: {id: string; couponCode?: string; pointAmount?: number; receiptEmail?: string; actor: import("@/module/session/_type/actor").Actor; now: Date},
) => Promise<{status: "no_order"} | {status: "not_owner"} | {status: "already_canceled"} | {status: "already_paid"} | {status: "paid"}>;
declare const readUser: (
	database: Database,
	params: {id: string; actor: import("@/module/session/_type/actor").Actor},
) => Promise<{status: "no_user"} | {status: "found"; user: import("@/module/user/_type/user").User}>;
declare const buildUserResponse: typeof import("./server/examples/route-declare-response-fields-one-by-one/02-correct-2").buildUserResponse;
declare const buildOrderResponse: (order: import("@/module/order/_type/order").Order) => import("@/module/order/order.schema").OrderResponse;
declare const sendOrderMail: typeof import("@/module/order/_service/send-order-mail").sendOrderMail;
declare const http_status: typeof import("@/constant/http-status").http_status;
declare const HTTPException: typeof import("hono/http-exception").HTTPException;
declare const routePath: typeof import("hono/route").routePath;
declare const env_mail_url: typeof import("@/config/env").env_mail_url;
declare const createMailSender: typeof import("@/module/mail/_service/create-mail-sender").createMailSender;
declare const logError: typeof import("@/module/log/_service/log-error").logError;
declare const createApiRouter: typeof import("@/http/create-api-router").createApiRouter;
declare const createApiRoute: typeof import("@/http/create-api-route").createApiRoute;
declare const getActor: typeof import("@/http/get-actor").getActor;
declare const buildApiError: typeof import("@/http/build-api-error").buildApiError;
declare const buildErrorContent: typeof import("@/http/build-error-content").buildErrorContent;
declare const answerRefusal: typeof import("@/http/answer-refusal").answerRefusal;
declare const createOrderRoute: typeof import("@/module/order/order.route").createOrderRoute;
declare const createCouponRoute: typeof import("@/module/coupon/coupon.route").createCouponRoute;
declare const cancelOrder: typeof import("@/module/order/_service/cancel-order").cancelOrder;
declare const placeOrder: typeof import("@/module/order/_service/place-order").placeOrder;
declare const endCoupon: typeof import("@/module/coupon/_service/end-coupon").endCoupon;
declare const saveCouponExpiry: typeof import("@/module/coupon/_query/save-coupon-expiry").saveCouponExpiry;
declare const lockOrder: typeof import("@/module/order/_query/lock-order").lockOrder;
declare const findStock: typeof import("@/module/stock/_query/find-stock").findStock;
declare const saveStockChange: typeof import("@/module/stock/_query/save-stock-change").saveStockChange;
declare const saveOrderQuantity: typeof import("@/module/order/_query/save-order-quantity").saveOrderQuantity;
declare const saveOrder: typeof import("@/module/order/_query/save-order").saveOrder;
declare const validateOrderQuantityChange: typeof import("@/module/order/_function/validate-order-quantity-change").validateOrderQuantityChange;
declare const buildNewOrder: typeof import("@/module/order/_function/build-new-order").buildNewOrder;
declare const orderSchema: typeof import("@/module/order/order.schema").orderSchema;
declare const placeOrderSchema: typeof import("@/module/order/order.schema").placeOrderSchema;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 날짜 선택의 프롭스
//
// @caution  달력은 팝업으로 표시되므로, `play`에서는 canvas가 아니라 screen에서 찾습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface DatePickerProps {
	label: string;
	value: string;
	onChange?: (value: string) => void;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바코드 스캐너의 프롭스
//
// @constraint  카메라가 있는 경우에만 스캔 화면이 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface BarcodeScannerProps {
	onScan: (code: string) => void;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 접힌 영역의 프롭스
//
// title  버튼의 이름입니다. 버튼을 누르면 같은 이름의 region이 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface FoldProps {
	title: string;
	children: ReactNode;
}
declare module "@/component/ui/date-picker/date-picker" {
	export const DatePicker: (props: DatePickerProps) => ReactElement;
}
declare module "@/component/widget/barcode-scanner/barcode-scanner" {
	export const BarcodeScanner: (props: BarcodeScannerProps) => ReactElement;
}
declare module "@/component/ui/fold/fold" {
	export const Fold: (props: FoldProps) => ReactElement;
}
declare module "vitest/browser" {
	export const userEvent: {hover: (element: Element) => Promise<void>; unhover: (element: Element) => Promise<void>};
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오늘 날짜의 조회
//
// @desc        오늘 날짜를 `YYYY-MM-DD` 형식으로 반환합니다.
// @constraint  story에서는 `sb.mock`으로 대체합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@/util/date/get-today" {
	export const getToday: () => string;
}

declare module "@/component/ui/select/select" {
	export interface SelectOption {
		value: string;
		label: string;
	}
	export interface SelectProps {
		size: "small" | "medium" | "large";
		value: string;
		options: SelectOption[];
		disabled?: boolean;
		onChange: (value: string) => void;
	}
	export const Select: (props: SelectProps) => ReactElement;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// story의 API 응답 대체
//
// @desc  story 하나의 응답만 대체하며, 나머지 요청에는 공유 handler의 응답이 반환됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@story/mock-api" {
	export const mockApi: {use: (...handlers: import("msw").RequestHandler[]) => void};
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 요약 컴포넌트
//
// @exception  주문을 직접 조회하는 컴포넌트이므로 프롭스가 없습니다(예제 프로젝트의 AGENTS.md).
// -----------------------------------------------------------------------------------------------------------------------------------------
declare module "@/component/widget/order-summary/order-summary" {
	export const OrderSummary: () => ReactElement;
}
interface TextFieldProps {
	label: string;
	value: string;
	placeholder?: string;
	error?: boolean;
	helperText?: string;
	disabled?: boolean;
	onChange: (value: string) => void;
}
declare module "@/component/ui/text-field/text-field" {
	export const TextField: (props: TextFieldProps) => ReactElement;
}
declare module "@/component/ui/divider/divider" {
	export const Divider: () => ReactElement;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장 버튼의 프롭스
//
// isBusy  전달하지 않은 상태를 나타내는 이름이 없으므로, 첫 story의 이름에는 반대말을 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SaveButtonProps {
	isBusy?: boolean;
	onClick: () => void;
}
declare module "@/component/ui/save-button/save-button" {
	export const SaveButton: (props: SaveButtonProps) => ReactElement;
}
declare module "@/component/ui/search-input/search-input" {
	export const SearchInput: (props: SearchInputProps) => ReactElement;
}
declare module "@/component/widget/user-card/user-card" {
	export const UserCard: (props: UserCardProps) => ReactElement;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 요지 아래에 있는 짧은 예가 쓰는 이름
//
// RowActions  목록의 행에 대한 동작입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RowActions {
	onSelect: (row: Row) => void;
}
declare const openRow: (id: string) => void;
declare const orders: Order[];
declare const getOrderTone: (order: Order) => string;
