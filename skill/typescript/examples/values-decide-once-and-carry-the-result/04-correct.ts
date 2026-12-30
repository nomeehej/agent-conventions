const comparisonSeries = seriesItems.map((series, seriesIndex) => ({
	...series,
	colorToken: getSeriesColorToken(series.role, seriesIndex),
}));

const chartSeries = comparisonSeries.map((series) => ({
	id: series.id,
	colorToken: series.colorToken,
}));
