<div
	className={clsx("ordersPage__virtualRow")}
	// 타입을 단언한다. React.CSSProperties가 CSS 변수 키를 허용하지 않기 때문이다.
	style={{"--ordersPage-rowOffset": `${rowOffset}px`} as CSSProperties}
/>
