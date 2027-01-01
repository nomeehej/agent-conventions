---
layer: full
readWhen: `@container`를 쓰거나 열 배치를 브레이크포인트로 바꾸려 할 때
---

# 브레이크포인트 추가 전의 고유 크기 지정 검토

브레이크포인트를 더하기 전에 `flex-wrap`, `repeat(auto-fit, minmax(min(100%, 240px), 1fr))`, `clamp()`로 배치할 수
있는지 확인합니다.
실제 슬롯의 폭에 따라 구조를 바꾸면 `@container`, 뷰포트 폭에 따라 바꿀 때만 `@media`를 씁니다.
버튼과 입력은 폭을 정하지 않고 사용처가 정합니다.

`@media`는 같은 컴포넌트를 본문에서 좁은 사이드바로 옮겨도 실제 슬롯 폭을 반영하지 못합니다.
뷰포트 폭을 보기 때문입니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"고유 크기 지정만으로<br>배치할 수 있는가?"} -- 아니요 --> q2{"실제 슬롯 폭에 따라<br>구조를 바꾸는가?"} -- 아니요 --> r3("@media")
	q1 -- 예 --> r1("flex-wrap, auto-fit, clamp")
	q2 -- 예 --> r2("@container")
```

| 필요한 변화 | 사용할 방법 |
| --- | --- |
| 한 줄에 안 들어가 줄을 바꿈 | `flex-wrap: wrap` + `flex: 1 1 <기준폭>` |
| 폭에 따라 열 개수가 달라짐 | `repeat(auto-fit, minmax(min(100%, <기준폭>), 1fr))` |
| 슬롯을 채우되 최대 폭에서 멈춤 | `flex: 1 1 <기준폭>` + `max-width` |
| 여백이나 글자 크기가 조금씩 달라짐 | `clamp(<최소>, <선호>, <최대>)` |
| 뷰포트 폭에 따라 사이드바를 숨기거나 표를 카드 목록으로 바꿈 | `@media`. 위치는 6.1을 따릅니다 |
| 실제 슬롯 폭에 따라 구조를 바꿈 | `@container` |

`minmax(240px, 1fr)`의 고정 최솟값도 `min(100%, 240px)`로 제한합니다.
슬롯보다 크면 넘치기 때문입니다.

## 컨테이너 쿼리 자리

| `@container` 작성 위치 | 기준 |
| --- | --- |
| 크기를 제공하는 조상 | `container-type: inline-size`를 선언합니다 |
| 크기 조건으로 바꿀 요소 | 해당 조상의 자손입니다. 자기 크기를 조건으로 자신을 바꾸지 않습니다 |
| 조건 숫자와 블록 위치 | 내용이 깨지는 컨테이너 폭으로 정합니다. 뷰포트용 세 값을 강제로 재사용하지 않고 소유자 파일의 기본 선언 뒤, `@media` 블록 앞에 모읍니다 |

## 폭 소유자

버튼과 입력은 `padding`, `min-height`, 글자 크기까지만 소유합니다.
폭은 사용처가 정합니다.

참고: [Every Layout: Switcher, @media 대신 flex-basis와 줄바꿈](https://every-layout.dev/layouts/switcher/),
[MDN: 컨테이너 쿼리](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries).

**Incorrect 1 (열 개수를 브레이크포인트마다 직접 지정합니다):**

```css
.productsPage__grid {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 16px;
}

@media (width < 1440px) {
	.productsPage__grid {
		grid-template-columns: repeat(3, 1fr);
	}
}

@media (width < 1024px) {
	.productsPage__grid {
		grid-template-columns: repeat(2, 1fr);
	}
}

@media (width < 640px) {
	.productsPage__grid {
		grid-template-columns: 1fr;
	}
}
```

**Correct 1 (사용 가능한 폭에 따라 열 개수를 조정합니다):**

```css
.productsPage__grid {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
	gap: 16px;
}
```

**Incorrect 2 (버튼이 자기 폭을 뷰포트로 정합니다):**

```css
.button__root {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-height: 40px;
	padding: 0 var(--app-space-control-inline);
	width: 300px;
}

@media (width < 1024px) {
	.button__root {
		width: 200px;
	}
}

@media (width < 640px) {
	.button__root {
		width: 100%;
	}
}
```

**Correct 2 (버튼은 폭을 정하지 않고 모양만 소유합니다):**

```css
/* button.css */
.button__root {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-height: 40px;
	padding: 0 var(--app-space-control-inline);
}
```

**Correct (폭은 사용처가 자기 배치 안에서 정합니다):**

```css
/* form-footer.css */
.formFooter__root {
	display: flex;
	flex-wrap: wrap;
	justify-content: flex-end;
	gap: var(--app-space-inline);
}

.formFooter__action {
	flex: 1 1 200px;
	max-width: 300px;
}
```

**Correct (값이 매끄럽게 변하면 `clamp`를 씁니다):**

```css
.productsPage__hero {
	padding-block: clamp(24px, 4vw, 64px);
	font-size: clamp(1.5rem, 1rem + 2vw, 2.5rem);
}
```
