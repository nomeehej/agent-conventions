// page/product-detail/product-detail-chart.tsx
import {range} from "es-toolkit";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 상세 차트의 상수
//
// chart_axis_tick_count  축에 표시되는 눈금의 수입니다. 6개를 초과하는 경우, 차트의 폭이 좁아 눈금의 글자가 겹칩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
const chart_axis_tick_count = 6;

const tickTimes = range(chart_axis_tick_count).map((tickIndex) => formatTickTime(tickIndex));
