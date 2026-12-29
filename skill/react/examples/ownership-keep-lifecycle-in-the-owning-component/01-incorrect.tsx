// component/widget/chart-card/chart-card.tsx
export const ChartCard = (props: ChartCardProps) => {
	const containerRef = useRef<HTMLDivElement>(null);
// [!code error]
	const chart = useChartInstance(containerRef);

	useEffect(function applyChartOption() {
// [!code error]
		chart?.setOption(props.option);
// [!code error]
	}, [chart, props.option]);

	return <div ref={containerRef} className={clsx("chartCard__canvas")} />;
};
