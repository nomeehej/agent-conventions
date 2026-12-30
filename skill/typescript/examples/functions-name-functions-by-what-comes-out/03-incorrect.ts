// page/orders/_function/build-period-labels.ts
import type {DateRange} from "@/util/date/normalize-date-range";

export const buildPeriodLabels = (current: DateRange, previous: DateRange) => {
// [!code error]
	const toText = (range: DateRange) => `${range.startDate} ~ ${range.endDate}`;

	return {current: toText(current), previous: toText(previous)};
};
