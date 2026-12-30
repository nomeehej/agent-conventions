const legendSeries = seriesItems.map((series, seriesIndex) => ({
	id: series.id,
	colorToken: getSeriesColorToken(series.role, seriesIndex),
}));

const chartSeries = seriesItems.map((series, index) => ({
	id: series.id,
	colorToken: colorTokenById.get(series.id) ?? getSeriesColorToken(series.role, index),
}));
