// component/widget/chart-card/chart-card.tsx
// [!code error]
// 생성, resize, 정리가 _hook/use-chart-instance.ts로 빠져 이 파일에서 흐름이 안 보입니다.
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
