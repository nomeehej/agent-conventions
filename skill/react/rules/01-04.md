---
layer: brief
checkedBy: Biome(`ui`, `widget`, 라우트의 가져오기 방향, 폴더 경계)
---

# 컴포넌트 가져오기의 레이어 방향과 폴더 경계

가져오기는 `page` → `widget` → `ui` → 루트 방향과 같은 레이어 안에서만 하고 순환을 만들지 않습니다.
폴더 밖에서는 진입 파일과 역할 폴더만 가져오며, 다른 화면과 라우트 프레임 안의 파일은 가져오지 않습니다.

가져오기는 레이어 방향과 폴더 경계를 **모두** 지킵니다.
경로 모양이 아니라 가져오는 파일의 위치로 판정합니다.
모든 경로가 `@/`로 시작하기 때문입니다.

## 레이어 방향

가져오기는 화살표 방향으로만 흐릅니다.
중간 레이어는 건너뛸 수 있습니다.

```mermaid
flowchart LR
	router("라우터, 앱 진입 파일") --> page("page")
	page --> widget("component/widget")
	widget --> ui("component/ui")
	ui --> root("루트 레이어<br>util, constant, type, hook<br>store, service, config, asset")
```

| 가져오는 쪽 | 가져올 수 있는 레이어 |
| --- | --- |
| 루트 레이어 | 루트 레이어 |
| `component/ui` | 루트 레이어, `ui` |
| `component/widget` | 루트 레이어, `ui`, `widget` |
| `page` | 루트 레이어, `ui`, `widget` |
| 라우터와 앱 진입 파일 | 전부 |

같은 레이어의 공개 컴포넌트끼리 조립할 수 있지만 순환 가져오기는 만들지 않습니다.
루트 레이어는 `util`, `constant`, `type`, `hook`, `store`, `service`, `config`, `asset`입니다.

## 폴더 경계

같은 폴더 안의 파일끼리는 자유롭게 가져옵니다.
폴더 밖에서는 그 폴더의 진입 파일과 역할 폴더만 가져옵니다.

| 가져오려는 대상 | 가져올 수 있는 파일 |
| --- | --- |
| `ui`, `widget`의 진입 파일과 역할 폴더 | 레이어 방향을 지키는 파일 |
| 화면과 라우트 프레임의 진입 파일 | 라우터 |
| 다른 화면이나 라우트 프레임 안의 파일 | 없음. 역할 폴더도 같고 같은 그룹 안의 화면끼리도 같습니다 |
| 진입 파일이 아닌 컴포넌트 파일 | 같은 폴더의 파일 |

## 유의 사항

- 테스트 파일은 마운트할 컴포넌트를 폴더 밖에서도 직접 가져옵니다.
- 진입 파일이 아닌 컴포넌트의 프롭스 타입도 폴더 밖에서 가져오지 않습니다. 폴더 밖과 함께 쓰는 계약은 `_type`에 둡니다.
- `ui`, `widget`의 역할 폴더는 외부에서 쓴다는 이유만으로 루트로 옮기지 않습니다. 소유자의 공개 영역이기 때문입니다.

## 관련 규칙

- 1.3: 소유자, 진입 파일, 역할 폴더의 정의
- typescript 3.6: 함수를 루트 `util`로 올리는 기준
- 13.1: 플러그인과 경로 설정으로 하는 검사

참고: [Feature-Sliced Design: 레이어 가져오기
규칙](https://feature-sliced.design/docs/reference/layers#import-rule-on-layers).

**Incorrect 1 (폴더 밖에서 `widget` 폴더의 진입 파일이 아닌 컴포넌트를 가져옵니다):**

```tsx
// page/orders/orders-page.tsx
import {OrderTableRow} from "@/component/widget/order-table/order-table-row";
```

**Correct 1 (폴더 밖에서는 진입 파일을 가져옵니다):**

```tsx
// page/orders/orders-page.tsx
import {OrderTable} from "@/component/widget/order-table/order-table";
```

**Incorrect 2 (다른 라우트 안의 컴포넌트를 가져옵니다):**

```tsx
// page/order-detail/order-detail-page.tsx
import {ProductTableSection} from "@/page/product-detail/product-table-section";
```

**Correct 2 (두 라우트가 공유하는 화면 독립 컴포넌트는 공용 레이어에 둡니다):**

```tsx
// component/widget/product-table/product-table.tsx
export const ProductTable = (props: ProductTableProps) => <section className={clsx("productTable__root")}>{props.children}</section>;
```
```tsx
// page/order-detail/order-detail-page.tsx
import {ProductTable} from "@/component/widget/product-table/product-table";
```

**Incorrect 3 (`ui`가 `widget`을 가져옵니다):**

```tsx
// component/ui/line-chart/line-chart.tsx
import {ChartCard} from "@/component/widget/chart-card/chart-card";
```

**Correct 3 (방향을 뒤집어 `widget`이 `ui`를 가져옵니다):**

```tsx
// component/widget/chart-card/chart-card.tsx
import {LineChart} from "@/component/ui/line-chart/line-chart";
```

**Incorrect 4 (외부에서 사용한다는 이유만으로 역할 폴더의 파일을 루트로 옮깁니다):**

```ts
// type/chart-series.ts
export interface ChartSeries {
	points: ChartPoint[];
}

// page/product-detail/_function/build-chart-option.ts
import type {ChartSeries} from "@/type/chart-series";
```

**Correct 4 (역할 폴더의 파일은 레이어 방향만 지키면 밖에서도 가져옵니다):**

```ts
// page/product-detail/_function/build-chart-option.ts
import type {ChartSeries} from "@/component/ui/line-chart/_type/chart-series";
import {chart_series_line} from "@/component/ui/line-chart/_constant/series";
```
