---
layer: full
readWhen: 화면 소유 판정이나 파일 이동, 합치기가 걸릴 때
---

# 다른 소유자의 모습을 바꾸는 방법의 순서

다른 소유자의 모습은 차례로 확인해 바꿉니다: 최상위 배치만 다르면 사용처가 `className`으로 자기 클래스를 넘기고, 여러
곳의 내부 모습이 같으면 소유자가 `variant` 프롭으로 수정자를 노출합니다.
화면 소유로 판정되면 화면 폴더로 옮기고, 셋 다 아닐 때만 2.2의 선택자를 씁니다.

```mermaid
flowchart LR
	q1{"최상위 배치만<br>다른가?"} -- 아니요 --> q2{"여러 사용처에서<br>같은 내부 모습인가?"} -- 아니요 --> q3{"레이어 판정이<br>화면 소유인가?"} -- 아니요 --> r4("내 최상위 블록에서<br>선택자로 지정")
	q1 -- 예 --> r1("사용처가<br>className 전달")
	q2 -- 예 --> r2("소유자가<br>variant 프롭 노출")
	q3 -- 예 --> r3("화면 폴더로 이동,<br>표시가 없으면 부모에 합침")
```

| 상황 | 방법 | 수정 위치 |
| --- | --- | --- |
| 최상위 배치만 다름 | 사용처가 `className`을 넘겨 자기 클래스로 스타일을 줍니다 | 사용처 TSX와 CSS |
| 내부 모습이 여러 사용처에서 같게 반복됨 | 소유자가 `variant` 프롭으로 수정자를 노출합니다 | 소유자 TSX와 CSS, 사용처 TSX |
| 레이어 판정 결과가 화면 소유임 | 프롭을 추가하지 않고 화면 폴더로 파일을 옮깁니다. 활성화된 프레임워크 규약이 컴포넌트를 요구하는 표시가 없으면 부모 컴포넌트와 CSS 블록에 합칩니다 | 파일 위치와 이름 |

화면 소유 여부는 사용 횟수가 아니라 활성화된 프레임워크 규약으로 판단합니다.
세 방법이 모두 맞지 않으면 2.2에 따라 내 최상위 블록 안에서
선택자로 지정합니다.
`className`을 최상위까지만 전달하는 경계는 3.4가 정합니다.

참고: [BEM 문서: 블록을 바꾸는 방법 선택](https://bem.info/en/methodology/block-modification/),
[BEM FAQ: 수정자와 믹스 선택](https://bem.info/en/methodology/faq/#a-modifier-or-a-mix-which-one-should-i-create).

**Incorrect 1 (최상위 배치를 `className`으로 바꿀 수 있는데도 다른 소유자의 클래스를 선택합니다):**

```tsx
<ChartCard dailyCounts={dailyCounts} />
```

```css
/* page/product-detail/product-detail-page.css */
.productDetailPage__root {
	& .chartCard__root {
		grid-area: chart;
		margin-block-end: 16px;
	}
}
```

**Correct 1 (최상위 배치는 사용처가 자기 클래스로 잡습니다):**

```tsx
<ChartCard dailyCounts={dailyCounts} className={clsx("productDetailPage__chartCard")} />
```

```css
/* page/product-detail/product-detail-page.css */
.productDetailPage__chartCard {
	grid-area: chart;
	margin-block-end: 16px;
}
```

**Correct (여러 화면이 쓰는 모양은 소유자가 `variant` 프롭으로 노출합니다):**

```tsx
<ChartCard dailyCounts={dailyCounts} variant="muted" />
```

```css
/* component/widget/chart-card/chart-card.css */
.chartCard__caption--muted {
	color: #8c8c8c;
}
```

**Correct (화면 소유로 판정한 컴포넌트를 화면 폴더로 옮기고 컴포넌트로 둘 표시가 없으면 부모에 합칩니다):**

```text
before
  component/widget/chart-card/chart-card.tsx      product-detail 화면의 뷰모델 타입을 받음
  component/widget/chart-card/chart-card.css      productDetailPage만 내부를 덮어썼음

after, 프레임워크 규약이 컴포넌트를 요구하는 표시가 있을 때
  page/product-detail/chart-card.tsx
  page/product-detail/chart-card.css  chartCard__*로 소유자 하나

after, 그런 표시가 없을 때
  page/product-detail/product-detail-page.tsx     JSX로 합침
  page/product-detail/product-detail-page.css     productDetailPage__chart*로 합침
```
