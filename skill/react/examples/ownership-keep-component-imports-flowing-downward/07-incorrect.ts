// type/chart-series.ts
export interface ChartSeries {
	points: ChartPoint[];
}

// page/product-detail/_function/build-chart-option.ts
import type {ChartSeries} from "@/type/chart-series";
