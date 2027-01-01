---
layer: full
readWhen: 사물이나 유저가 행위자인 문장을 고치거나 바꿔 쓸 낱말을 찾을 때
---

# 동작과 화면 상태를 적는 문장

함수는 `[기준]에 따라 [동작]하며, [결과]를 반환합니다`처럼 동사로, 화면은 유저의 행동 대신 상태를 `[조건]인 경우`로,
나타나는 것은 `표시됩니다`처럼 피동으로 적습니다.
합쇼체에 마침표를 찍고, 사물 행위자, 비유, 의인화, 줄인 말 없이 개발 문서의 낱말(최하단, 페이지)을 씁니다.
도구는 문장을 못 보므로 소리 내어 읽고 고칩니다.

## 구성

| 내용 | 문장의 꼴 |
| --- | --- |
| 함수의 `@desc` | `[기준]에 따라 [동작]하며, [결과]를 반환합니다.` |
| 조건과 결과 | `[조건]인 경우, [결과]합니다.` |
| 화면에 나타나는 것 | 피동으로 적습니다. 예: 표시됩니다, 전달됩니다, 포함됩니다 |
| 제목 | 선언의 이름을 한국어로 옮긴 명사. 예: 노트 전송, 열린 세션 조회 |

## 판단 기준

| 기준 | 쓰지 않는 문장 | 쓰는 문장 |
| --- | --- | --- |
| 사물을 행위자로 쓰지 않습니다 | 셀이 보이는 수 | 셀에 표시되는 수 |
| 유저가 아니라 화면의 상태를 조건으로 적습니다 | 바닥을 보던 유저만 새 줄을 따라갑니다 | 스크롤이 최하단인 경우, 새로운 대화를 계속 따라갑니다 |
| 함수가 하는 일과 결과를 적습니다 | 종류마다의 글과 수를 함께 줍니다 | 종류에 따라 수를 문자열로 변환하며, 반올림 전의 수를 함께 반환합니다 |
| 개발 문서의 낱말을 씁니다 | 바닥, 맨 위, 쪽, 줍니다, 받습니다 | 최하단, 최상단, 페이지, 반환합니다, 전달됩니다 |

- 마침표로 끝나는 합쇼체로 씁니다.
- 비유, 의인화, 줄인 말을 쓰지 않습니다.
- 문장을 소리 내어 읽고 어색하면 고칩니다. 도구는 문장을 확인하지 못합니다.

**Incorrect 1 (유저를 행위자로 쓰고 화면의 상태를 비유로 적습니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 새 메시지 추적 훅
//
// @desc        유저가 바닥을 보고 있으면 새 메시지를 따라가 줍니다.
// @constraint  위쪽을 읽는 유저는 방해하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const useNewestMessageFollow = (listRef: RefObject<HTMLElement | null>, messageCount: number) => {
	const isAtBottomRef = useRef(true);

	const handleListScroll = () => {
		const list = listRef.current;
		if (list === null) return;

		isAtBottomRef.current = list.scrollTop + list.clientHeight >= list.scrollHeight;
	};

	useEffect(function scrollToNewestMessage() {
		if (messageCount > 0 && isAtBottomRef.current) listRef.current?.scrollTo({top: listRef.current.scrollHeight});
	}, [listRef, messageCount]);

	return handleListScroll;
};
```

**Correct 1 (화면의 상태를 조건으로 적습니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 새 메시지 추적 훅
//
// @desc        스크롤이 최하단인 경우, 새로운 메시지가 추가될 때마다 최하단으로 스크롤합니다.
// @constraint  스크롤이 최하단이 아닌 경우, 현재의 스크롤 위치를 유지합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const useNewestMessageFollow = (listRef: RefObject<HTMLElement | null>, messageCount: number) => {
	const isAtBottomRef = useRef(true);

	const handleListScroll = () => {
		const list = listRef.current;
		if (list === null) return;

		isAtBottomRef.current = list.scrollTop + list.clientHeight >= list.scrollHeight;
	};

	useEffect(function scrollToNewestMessage() {
		if (messageCount > 0 && isAtBottomRef.current) listRef.current?.scrollTo({top: listRef.current.scrollHeight});
	}, [listRef, messageCount]);

	return handleListScroll;
};
```

**Incorrect 2 (셀을 행위자로 쓰고 하는 일을 말하지 않습니다):**

```ts
import {formatQuantity} from "@/util/number/format-quantity";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재고 셀의 값 생성
//
// @desc  셀이 보여 줄 글과 원래 수를 함께 줍니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildStockCell = (row: ProductRow) => ({text: formatQuantity(row.stock), amount: row.stock});
```

**Correct 2 (변환과 반환하는 값을 동사로 적습니다):**

```ts
import {formatQuantity} from "@/util/number/format-quantity";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재고 셀의 값 생성
//
// @desc  재고를 표시용 문자열로 변환하며, 정렬에 사용할 원래의 수를 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildStockCell = (row: ProductRow) => ({text: formatQuantity(row.stock), amount: row.stock});
```
