---
layer: brief
checkedBy: `check.ts --rule 1.3`(구조 낱말과 치수)
---

# 요소와 수정자의 역할 기반 이름

요소와 수정자는 UI 역할로 짓습니다(`card__toolbar`, `card__body--dense`).
`container`, `wrapper`, `wrap`, `box`, `inner`, `outer`는 합성어로도 쓰지 않고, `gap12`처럼 숫자에 뜻을 담지 않습니다.

구조나 치수는 이름에 담지 않습니다.
이름만 보고 화면에서 그 요소를 한 단어로 부를 수 있으면 역할 이름입니다.
수정자를 붙일 수 있는지는 3.2가 정합니다.

참고: [BEM FAQ: 수정자 이름은 의미로](https://bem.info/en/methodology/faq/#how-to-choose-a-name-for-a-modifier),
[BEM 문서: 선택자 이름은 BEM 엔티티를 정확히 설명합니다](https://bem.info/en/methodology/css/#naming).

**Incorrect 1 (역할 대신 구조나 치수로 이름을 짓습니다):**

```css
.card__wrapper {
	display: flex;
}

.card__box {
	padding: 12px;
}

.card__body--gap12 {
	gap: 12px;
}
```

**Correct 1 (역할과 상태를 기준으로 이름을 붙입니다):**

```css
.card__toolbar {
	display: flex;
}

.card__body {
	padding: 12px;
}

.card__body--dense {
	gap: 12px;
}
```
