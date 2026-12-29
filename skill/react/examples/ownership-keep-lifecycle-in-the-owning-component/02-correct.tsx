// component/widget/chart-card/chart-card.tsx

// -----------------------------------------------------------------------------------------------------------------------------------------
// 차트 카드
//
// @desc     전달된 옵션에 따라 차트를 표시합니다.
// @caution  차트는 외부 라이브러리의 인스턴스이므로, 크기 변경과 해제를 이 컴포넌트에서 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ChartCard = (props: ChartCardProps) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const chartRef = useRef<ChartInstance | null>(null);

	useEffect(function attachChart() {
		if (!containerRef.current) return;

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
