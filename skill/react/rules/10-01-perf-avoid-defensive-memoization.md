---
layer: brief
---

# `useMemo`, `useCallback`, `memo`의 허용 근거

`useMemo`, `useCallback`, `memo`는 외부 참조 계약, 이펙트 재구독, 실측 병목, 지연 값 하위 트리에만 이유를 적고 씁니다.
React Compiler를 쓰면 더하지 않습니다.

`useMemo`, `useCallback`, `memo`는 아래 네 경우에만 씁니다.
어느 경우든 comment 3.3에 따라 이유를 남깁니다.

| 허용 근거 | 확인할 내용 |
| --- | --- |
| 외부 라이브러리의 참조 계약 | 참조 변경이 상태 초기화나 구독 재설치로 이어짐 |
| 불필요한 이펙트 재구독 | 객체, 배열이 이펙트 밖에서도 필요하고 재구독이 확인됐고 의존성을 더 줄일 수 없음 |
| 실측 병목 | 계산이나 렌더 비용을 실제로 측정했음 |
| 지연 값을 받는 하위 트리 | 10.3이 `memo`를 요구함 |

계산이나 함수가 다시 실행된다는 사실만으로 메모이제이션하지 않습니다.
이펙트에서만 쓰는 객체, 배열은 이펙트 안에서 만들고 원본 값에 의존합니다.
정확성을 캐시에 의존하지 않습니다.
React는 `useMemo`, `useCallback` 캐시를 버릴 수 있기 때문입니다.
React Compiler를 쓰는 프로젝트에서는 수동 메모이제이션을 더하지 않습니다.
컴파일러가 같은 최적화를 이미 제공하기 때문입니다.

참고: [React 문서: useMemo를 어디에나 쓸 필요는 없습니다](https://react.dev/reference/react/useMemo),
[React 문서: memo를 어디에나 쓸 필요는 없습니다](https://react.dev/reference/react/memo),
[React 문서: React Compiler 소개](https://react.dev/learn/react-compiler/introduction).

**Incorrect 1 (단순 가공을 습관적으로 메모이제이션합니다):**

```ts
const columns = useMemo(() => {
	return buildTableColumns(props.columns);
}, [props.columns]);
```

**Correct 1 (근거가 없으면 감싸지 않고 그대로 계산합니다):**

```ts
const columns = buildTableColumns(props.columns);
```

**Correct (측정한 계산 비용을 근거로 메모이제이션합니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 표에 표시되는 열
//
// @desc       열의 정의를 표에 전달하는 형식으로 변환합니다.
// @exception  열 2,000개의 변환 시간이 45ms로 측정되어, 열의 정의가 같은 경우 이전 결과를 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const columns = useMemo(() => buildTableColumns(props.columns), [props.columns]);
```

**Correct (이펙트에서만 쓰는 배열은 안에서 만들고 원본 값에 의존합니다):**

```ts
useEffect(function watchProducts() {
	return subscribeToProductChanges(props.products.map((product) => product.id));
}, [props.products]);
```
