// 이 내부 표시 계약은 stockCount의 undefined 대입을 허용한다. 키 존재 여부는 읽지 않는다.
return {
	metrics,
// [!code error]
	...(stockCount === undefined ? {} : {stockCount}),
};
