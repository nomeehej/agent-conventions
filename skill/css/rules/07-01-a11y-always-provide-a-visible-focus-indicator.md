---
layer: full
readWhen: 강제 색상 모드나 대비 기준을 맞춰야 할 때
---

# 눈에 보이는 포커스 표시 유지

`outline: none`은 대체 표시 없이 쓰지 않고, 표시는 기본 블록의 `:focus-visible`에 색뿐 아니라 형태(`outline`, 링,
테두리 두께)를 바꿔 선언합니다.
인접 배경과 3:1 이상인 2px 외곽선이 기본이며, `--focused` 수정자로 대체하지 않습니다.
`box-shadow` 링에는 투명한 `outline`이나 `forced-colors`의 시스템 색 외곽선을 함께 두고, `forced-color-adjust: none`은
쓰지 않습니다.

| 확인 항목 | 기준 |
| --- | --- |
| 표시 시점 | `:focus`보다 `:focus-visible`을 씁니다 |
| 표시 형태 | 색만 바꾸지 않고 `outline`, `box-shadow` 링, `border` 두께처럼 형태도 바꿉니다. 색각 이상에서도 구분할 수 있어야 합니다 |
| 컨벤션 기본값 | 인접 배경과 대비가 3:1 이상인 2 CSS px 이상의 외곽선을 씁니다 |
| 앱 상태 | `--focused` 같은 수정자로 대체하지 않습니다. 앱의 입력 방식 추적이 브라우저 판단이나 사용자 설정과 어긋날 수 있습니다 |
| 강제 색상 모드 | `forced-colors: active`에서는 `box-shadow`가 없어집니다. 투명한 `outline`을 함께 두거나 조건 안에서 시스템 색 외곽선을 제공합니다 |
| 사용자 색상 설정 | `forced-color-adjust: none`으로 끄지 않습니다 |

`:focus-visible`을 적용할지는 고정 규칙으로 가정하지 않습니다.
브라우저가 입력 방식과 사용자 설정으로 판단하기 때문입니다.
인접 색 대비는 WCAG 2.2 SC 1.4.11(AA) 기준입니다.
2 CSS px 둘레의 최소 면적과 3:1 대비는 SC 2.4.13(AAA) 기준입니다.

참고: [MDN: :focus-visible](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-visible),
[W3C: Understanding 2.4.13 Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html),
[MDN: forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors).

**Incorrect 1 (포커스 링을 제거하고 대체를 두지 않습니다):**

```css
.button__root {
	border: 1px solid #d9d9d9;

	&:focus {
		outline: none;
	}
}
```

**Correct 1 (`:focus-visible`에 형태가 바뀌는 표시를 기본 블록에 둡니다):**

```css
.button__root {
	border: 1px solid #d9d9d9;

	&:focus-visible {
		outline: 2px solid #1677ff;
		outline-offset: 2px;
	}
}
```

**Incorrect 2 (그림자 링만 두고 외곽선을 없애면 강제 색상 모드에서 표시가 사라집니다):**

```css
.input__field {
	border: 1px solid #d9d9d9;

	&:focus-visible {
		outline: none;
		outline-offset: 2px;
		border-color: #1677ff;
		box-shadow: 0 0 0 3px #1677ff;
	}
}
```

**Correct 2 (그림자 링에 투명한 외곽선을 함께 두어 강제 색상 모드에서도 표시를 남깁니다):**

```css
.input__field {
	border: 1px solid #d9d9d9;

	&:focus-visible {
		outline: 2px solid transparent;
		outline-offset: 2px;
		border-color: #1677ff;
		box-shadow: 0 0 0 3px #1677ff;
	}
}
```

**Incorrect 3 (포커스 표시를 수정자 안에만 둡니다):**

```css
.input__field--invalid {
	&:focus-visible {
		outline: 2px solid #1677ff;
		outline-offset: 2px;
	}
}
```

**Correct 3 (포커스 표시는 기본 블록에 둡니다):**

```css
.input__field {
	border: 1px solid #d9d9d9;

	&:focus-visible {
		outline: 2px solid #1677ff;
		outline-offset: 2px;
	}
}
```
