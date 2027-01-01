---
layer: brief
checkedBy: `hooks/check-critical-rules.sh`(블록 이름의 중복)
---

# CSS 파일별 고유한 블록 이름 하나

CSS 파일마다 고유한 블록 이름 하나를 쓰고 두 파일이 같은 블록을 나눠 쓰지 않으며, 새 블록은 먼저 `<블록>__`을
검색합니다.
자기 CSS 파일이 있는 컴포넌트는 자기 블록을 쓰고, 부모의 블록을 쓸 스타일은 부모 CSS 파일에 둡니다.
컴포넌트를 합치면 블록 하나로 다시 짓고 옛 블록은 그 요소로 바꿉니다.

| 상황 | 처리 |
| --- | --- |
| 새 스타일을 추가함 | 같은 블록 이름을 쓰는 파일이 있는지 레이어와 관계없이 먼저 확인합니다. `hooks/check-critical-rules.sh`가 CSS 전체에서 이 중복을 검사합니다. 훅이 없으면 `<블록 이름>__`으로 검색합니다 |
| 의미가 같아도 CSS 파일이 다름 | 블록 이름을 따로 짓습니다. 같은 화면 폴더의 다른 컴포넌트도 화면의 블록 이름을 쓰지 않습니다 |
| 부모 블록 이름을 계속 씀 | 스타일도 부모 CSS 파일에 둡니다 |
| 컴포넌트를 합침 | 합친 컴포넌트의 블록 이름 하나로 다시 짓고 옛 블록은 그 블록의 요소로 바꿉니다 |

참고: [BEM 문서: 엔티티 이름은 유일합니다](https://bem.info/en/methodology/naming-convention/#naming-convention),
[BEM 문서: 블록마다 CSS 파일을 나눕니다](https://bem.info/en/methodology/css/#dividing-code-into-parts).

**Incorrect 1 (이미 다른 소유자가 쓰는 블록 이름을 재사용합니다):**

```text
/* products route */
productsPage__header

/* orders route */
productsPage__header
```

**Correct 1 (소유자가 다르면 블록 이름을 따로 짓습니다):**

```text
/* products route */
productsPage__header

/* orders route */
ordersPage__header
```

**Incorrect 2 (부품의 CSS 파일이 부모 블록 이름을 그대로 씁니다):**

```text
/* page/product-detail/chart-card.css */
productDetailPage__chartCard
```

**Correct 2 (자기 CSS 파일이 있는 컴포넌트는 자기 블록 이름을 씁니다):**

```text
/* page/product-detail/chart-card.css */
chartCard__root
```

**Incorrect 3 (컴포넌트를 합치고도 옛 블록 이름을 한 파일에 그대로 둡니다):**

```text
/* page/product-detail/product-detail-page.css, chart-card 컴포넌트를 합친 뒤 */
productDetailPage__root
chartCard__root         <- 합치기 전 chart-card.css의 블록이 그대로 남음
chartCard__caption
```

**Correct 3 (합친 컴포넌트의 블록 이름 하나로 다시 짓고 옛 블록은 그 요소로 바꿉니다):**

```text
/* page/product-detail/product-detail-page.css, chart-card 컴포넌트를 합친 뒤 */
productDetailPage__root
productDetailPage__chart            <- 옛 chartCard__root
productDetailPage__chartCaption     <- 옛 chartCard__caption
```
