---
layer: brief
checkedBy: `check.ts --rule 1.1`(`.module.css` 파일과 가져오기)
---

# CSS Modules 표준이 없는 프로젝트의 일반 CSS 사용

별도 합의가 없으면 일반 `*.css`와 전역에서 고유한 클래스 이름을 쓰고, `.module.css`를 새로 만들거나 `styles.foo`로
참조하지 않습니다.
CSS Modules가 프로젝트의 공식 표준이고 이름 규칙이 따로 있으면 그 규칙을 따릅니다.

참고: [BEM 문서: 엔티티 이름은 유일합니다](https://bem.info/en/methodology/naming-convention/#naming-convention),
[BEM FAQ: 블록 이름을 요소와 수정자 이름에 넣는 이유(검색)](https://bem.info/en/methodology/faq/).

**Incorrect 1 (프로젝트 표준이 없는데도 CSS Modules를 기본처럼 씁니다):**

```tsx
import styles from "./products.module.css";

<section className={styles.hero}>
	<span className={styles.eyebrow}>Products</span>
</section>
```

```css
.hero {
	display: grid;
}

.eyebrow {
	letter-spacing: 0.08em;
}
```

**Correct 1 (기본으로 일반 CSS와 전역 고유 클래스 이름을 씁니다):**

```tsx
import {clsx} from "clsx";
import "./products-page.css";

<section className={clsx("productsPage__hero")}>
	<span className={clsx("productsPage__eyebrow")}>Products</span>
</section>
```

```css
.productsPage__hero {
	display: grid;
}

.productsPage__eyebrow {
	letter-spacing: 0.08em;
}
```
