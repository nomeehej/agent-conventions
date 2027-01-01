---
layer: brief
---

# 레이아웃 기준과 역할의 명시

`z-index`는 층 토큰을 쓰고, 뷰포트가 아닌 기준의 `sticky`, `fixed`는 기준 컨테이너를 파일 상자의 이름 줄에 적습니다.
로딩 대체 화면은 실제 내용과 같은 컨테이너 클래스 안에 넣어 높이를 함께 받습니다.

레이아웃의 기준과 역할은 클래스 이름과 선언에서 드러나야 합니다.
크기 고정 여부는 6.4를 따릅니다.

| 선언이나 요소 | 요구 사항 | 이유 |
| --- | --- | --- |
| `z-index` | 숫자 대신 층 토큰을 씁니다. 목록과 쌓임 맥락은 5.3을 따릅니다 | 토큰 이름으로 쌓임 순서를 읽습니다 |
| `sticky`, `fixed` | 기준이 뷰포트가 아닐 때만 기준 컨테이너를 파일 상자의 이름 줄에 적습니다 | 조상 조건은 해당 선언만으로 알 수 없습니다 |
| 로딩 대체 화면 | 실제 내용과 같은 컨테이너 클래스 안에 넣습니다 | 대체 화면에만 높이를 주면 교체 시 그 높이가 사라져 레이아웃이 튈 수 있습니다 |

`fixed`는 `transform`이 적용된 조상 아래에서 뷰포트 기준을 잃습니다.
`sticky`는 중간 조상에 `overflow: hidden`이나 `auto`가 있으면 그 조상이 기준이 됩니다.
그러면 뷰포트에 붙지 않습니다.

참고: [MDN: position sticky](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position#sticky),
[MDN: fixed의 포함 블록](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Display/Containing_block),
[web.dev: 늦게 뜨는 내용의 자리를 미리 잡기](https://web.dev/articles/optimize-cls#reserve-space).

**Incorrect 1 (층 숫자를 직접 적고 기준 컨테이너 설명이 없습니다):**

```css
.productDetailPage__toolbar {
	position: sticky;
	top: 0;
	z-index: 9999;
}
```

**Correct 1 (기준 컨테이너와 의도를 드러냅니다):**

```css
/* -------------------------------------------------------------------------------------------------------------------------------------- */
/* 상품 상세의 스타일                                                                                                                     */
/*                                                                                                                                        */
/* productDetailPage__toolbar  뷰포트가 아니라 productDetailPage__content의 스크롤을 기준으로 고정됩니다.                                 */
/* -------------------------------------------------------------------------------------------------------------------------------------- */
.productDetailPage__toolbar {
	position: sticky;
	top: 0;
	z-index: var(--app-z-index-sticky);
}

.productDetailPage__content {
	display: grid;
	min-height: 0;
	overflow-y: auto;
}
```

**Incorrect 2 (로딩 대체 화면에만 높이를 따로 적습니다):**

```tsx
<Suspense fallback={<LineChartSkeleton className={clsx("productDetailPage__chartSkeleton")} />}>
	<ProductDetailChartSection />
</Suspense>
```

```css
.productDetailPage__chartSkeleton {
	height: 320px;
}
```

**Correct 2 (대체 화면을 실제 내용과 같은 컨테이너 클래스 안에 넣습니다):**

```tsx
<div className={clsx("productDetailPage__chart")}>
	<Suspense fallback={<LineChartSkeleton />}>
		<ProductDetailChartSection />
	</Suspense>
</div>
```

```css
/* -------------------------------------------------------------------------------------------------------------------------------------- */
/* 상품 상세의 스타일                                                                                                                     */
/*                                                                                                                                        */
/* productDetailPage__chart  로딩 화면과 차트에 같은 최소 높이가 적용됩니다.                                                              */
/* -------------------------------------------------------------------------------------------------------------------------------------- */
.productDetailPage__chart {
	min-height: 320px;
}
```
