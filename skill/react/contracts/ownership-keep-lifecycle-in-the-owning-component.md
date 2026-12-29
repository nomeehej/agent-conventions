# Keep Library Lifecycle in the Owning Component

**Impact: MEDIUM (외부 라이브러리의 생명주기와 실행 흐름을 소유 컴포넌트에서 확인할 수 있습니다)**

외부 라이브러리의 인스턴스 생성, 크기 변경, 이벤트 구독, 정리는 하위 트리를 소유한 컴포넌트에 둡니다.
파일 분량을 줄이려고 생명주기를 커스텀 훅으로 옮기지 않습니다.

| 상황 | 처리 |
| --- | --- |
| 한 소유자만 쓰는 생명주기 | 해당 컴포넌트의 이펙트에 둡니다 |
| 여러 소유자가 같은 생명주기 계약을 실제로 호출함 | 훅으로 추출합니다 |
| 파일이 길어짐 | 길이는 분리 사유가 아닙니다. 생명주기는 두고 도메인 계산은 대표 둘 이상이 부를 때만 `_function`으로 뺍니다 |
| 이펙트 정리, 재설치 | 정리할 때 인스턴스 참조를 비우고 다시 설치할 때 새로 만듭니다. 상태에 남은 폐기된 인스턴스를 재사용하지 않습니다 |

참고: [React 문서: 이펙트로 React 밖 위젯
제어하기](https://react.dev/learn/synchronizing-with-effects#controlling-non-react-widgets),
[React 문서: 커스텀 훅 재사용, 생명주기 훅을 만들지 않습니다](https://react.dev/learn/reusing-logic-with-custom-hooks).

**Incorrect 1 (파일 분량을 줄이려고 생명주기를 훅으로 옮깁니다):**

```tsx
// component/widget/chart-card/chart-card.tsx
export const ChartCard = (props: ChartCardProps) => {
	const containerRef = useRef<HTMLDivElement>(null);
	const chart = useChartInstance(containerRef);

	useEffect(function applyChartOption() {
		chart?.setOption(props.option);
	}, [chart, props.option]);

	return <div ref={containerRef} className={clsx("chartCard__canvas")} />;
};
```

**Correct 1 (생명주기를 소유 컴포넌트가 직접 관리합니다):**

```tsx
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
```

> 나머지 예시와 예외는 [full rule](../rules/01-07-ownership-keep-lifecycle-in-the-owning-component.md)에 있습니다.
