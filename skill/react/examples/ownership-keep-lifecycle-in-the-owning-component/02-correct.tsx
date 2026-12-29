// component/widget/chart-card/chart-card.tsx
export const ChartCard = (props: ChartCardProps) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const chartRef = useRef<ChartInstance | null>(null);

	useEffect(function attachChart() {
		if (!containerRef.current) return;

		// 외부 차트 라이브러리 인스턴스이므로 만든 컴포넌트에서 resize와 dispose까지 처리합니다.
		const instance = mountChart(containerRef.current);
		const handleWindowResize = (_event: UIEvent) => {
			instance.resize();
		};

		window.addEventListener("resize", handleWindowResize);
		chartRef.current = instance;

		return () => {
			chartRef.current = null;
			window.removeEventListener("resize", handleWindowResize);
			instance.dispose();
		};
	}, []);

	useEffect(function applyChartOption() {
		chartRef.current?.setOption(props.option);
	}, [props.option]);

	return <div ref={containerRef} className={clsx("chartCard__canvas")} />;
};
