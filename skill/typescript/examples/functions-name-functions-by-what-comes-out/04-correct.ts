// page/orders/_function/build-period-labels.ts
import type {DateRange} from "@/util/date/normalize-date-range";

export const buildPeriodLabels = (current: DateRange, previous: DateRange) => {
// [!code ++]
	const formatPeriod = (range: DateRange) => `${range.startDate} ~ ${range.endDate}`;

	return {current: formatPeriod(current), previous: formatPeriod(previous)};
};
