// 이 내부 표시 계약은 stockCount에 undefined를 허용합니다. 키가 있는지는 보지 않습니다.
return {
	metrics,
// [!code error]
	...(stockCount === undefined ? {} : {stockCount}),
};
