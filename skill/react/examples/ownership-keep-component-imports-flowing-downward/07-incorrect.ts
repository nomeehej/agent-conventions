// type/chart-series.ts
// component/ui/line-chart/_type에 있던 타입을 page에서도 쓴다는 이유로 루트로 옮겼습니다.
export interface ChartSeries {
	points: ChartPoint[];
}

// page/product-detail/_function/to-chart-option.ts
import type {ChartSeries} from "@/type/chart-series";
