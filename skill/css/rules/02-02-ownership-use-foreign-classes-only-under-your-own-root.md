---
layer: brief
checkedBy: Stylelint(`selector-disallowed-list`, 최상위의 라이브러리 접두사만)
---

# 내 최상위 블록 안에서만 쓰는 다른 소유자 클래스

내 블록이 아닌 클래스(라이브러리, 다른 화면, `widget`)는 내 최상위 블록 안에서 `&`로 시작하는 선택자로만 씁니다:
`.productsPage__sidebar { & .MuiTreeItem-label {} }`.
직접 고칠 수 있는 소유자라면 2.3의 방법을 먼저 확인합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"내 블록 이름의<br>클래스인가?"} -- 아니요 --> q2{"내 최상위 블록 안에서<br>&로 시작하는가?"} -- 예 --> r2("허용")
	q1 -- 예 --> r1("이 규칙의 대상 아님")
	q2 -- 아니요 --> r3("금지")
```

| 선택자 | 판정 |
| --- | --- |
| `.MuiTreeItem-label { }` | 금지. 그 라이브러리를 쓰는 앱 전체에 적용됩니다 |
| `.chartCard__caption { }` | 금지. 화면 CSS에 두면 그 `widget`을 쓰는 모든 화면에 적용됩니다 |
| `.productsPage__sidebar { & .MuiTreeItem-label { } }` | 허용. 해당 인스턴스에만 적용됩니다 |
| `.productDetailPage__root { & .chartCard__caption { } }` | 허용. 다만 2.3의 세 방법이 맞지 않을 때만입니다 |
| `.productsPage__sidebar .MuiTreeItem-label { }` | 금지. 최상위 블록 안에서 `&`로 시작해야 합니다 |
| `.productsPage__sidebarToolbar .productsPage__sidebarTitle { }` | 이 규칙의 대상이 아닙니다. 같은 소유자의 클래스끼리 이은 선택자이기 때문입니다 |

## 유의 사항

다른 소유자의 DOM 경로는 결합자 개수를 제한하지 않습니다.
그 경로는 우리가 정하지 않기 때문입니다.
블록 중첩 깊이는 4.1을 따릅니다.
직접 수정할 수 있는 클래스라면 2.3의 세 방법을 먼저 확인합니다.
세 방법이 모두 맞지 않을 때 이 규칙을 적용합니다.

## 기계 검사 범위

`selector-disallowed-list`는 등록된 외부 라이브러리 접두사로 시작하는 최상위 선택자만 검사합니다.
다른 소유자의 블록 이름은 리뷰에서 파일 이름과 대조합니다.
문법이 같아 `selector-disallowed-list`에 걸리지 않기 때문입니다.

참고: [MUI 문서: 중첩 요소와 상태 클래스를 덮어쓰는 방법](https://mui.com/material-ui/customization/how-to-customize/),
[stylelint selector-disallowed-list](https://stylelint.io/user-guide/rules/selector-disallowed-list/).

**Incorrect 1 (최상위 블록 없이 라이브러리 클래스를 바로 씁니다):**

```css
.MuiTreeItem-content {
	border-radius: 4px;
}

.MuiTreeItem-label {
	color: #8c8c8c;
}
```

**Correct 1 (내 최상위 블록 안에서 외부 라이브러리 DOM을 선택자로 잡습니다):**

```css
.productsPage__sidebar {
	& .MuiTreeItem-content {
		border-radius: 4px;
	}

	& .MuiTreeItem-label {
		color: #8c8c8c;
	}
}
```

**Incorrect 2 (최상위 블록 없이 다른 소유자의 클래스를 바로 씁니다):**

```css
/* page/product-detail/product-detail-page.css */
.chartCard__caption {
	letter-spacing: 0.02em;
}

.card__title {
	font-size: 13px;
}
```

**Correct 2 (다른 소유자의 클래스도 내 최상위 블록 안에서 선택자로 잡습니다):**

```css
/* page/product-detail/product-detail-page.css */
.productDetailPage__chartSlot {
	min-height: 240px;

	& .chartCard__caption {
		letter-spacing: 0.02em;
	}

	& .card__title {
		font-size: 13px;
	}
}
```

**Incorrect 3 (최상위 블록을 열지 않고 바깥에서 이어 씁니다):**

```css
.productsPage__sidebarToolbar > .MuiButton-root > .MuiButton-startIcon {
	color: #8c8c8c;
}
```

**Correct 3 (소유자 API로 해결할 수 없으면 내 최상위 블록 안에서 선택합니다):**

```css
.productsPage__sidebarToolbar {
	& > .MuiButton-root > .MuiButton-startIcon {
		color: #8c8c8c;
	}
}
```
