---
title: Configure Stylelint to Enforce These Rules
titleKo: `stylelint` 자동 검사 규칙 설정
impact: MEDIUM
impactDescription: 자동 검사 범위를 설정으로 고정하고 의미 판단은 리뷰에 남깁니다
appliesWhen:
  - stylelint 설정을 새로 만들거나 규칙을 추가, 수정할 때
  - 이 컨벤션 중 어디까지 자동으로 잡히는지 확인할 때
reviewWith: >-
  ownership-use-foreign-classes-only-under-your-own-root, selector-limit-nesting-block-depth,
  naming-use-block-element-modifier-syntax
tags: tooling, stylelint, automation
---

## Configure Stylelint to Enforce These Rules

**Impact: MEDIUM (자동 검사 범위를 설정으로 고정하고 의미 판단은 리뷰에 남깁니다)**

`stylelint-config-standard`를 확장해 아래 규칙을 적용하고 기계가 확인하지 못하는 의미는 리뷰에서 판단합니다.

### 구성

| Stylelint 규칙 | 담당 컨벤션 |
| --- | --- |
| `selector-class-pattern` | `css/naming-use-block-element-modifier-syntax` |
| `max-nesting-depth` | `css/selector-limit-nesting-block-depth` |
| `keyframes-name-pattern` | `css/a11y-namespace-keyframes-and-respect-reduced-motion` |
| `property-disallowed-list`, `custom-property-pattern` | `css/values-tokenize-repeated-visual-values`의 지역 변수 금지와 `css/values-name-tokens-by-purpose`의 `app-` 접두사. 이름 패턴은 토큰 선언 파일에서만 켭니다 |
| `selector-attribute-name-disallowed-list` | `css/selector-use-pseudo-classes-for-dom-owned-states` |
| `selector-max-id` | `css/selector-use-classes-instead-of-element-selectors`. 선택은 클래스로만 합니다 |
| `selector-nested-pattern` | `css/selector-limit-nesting-block-depth`, `css/ownership-use-foreign-classes-only-under-your-own-root`. 중첩 선택자는 `&`로 시작합니다 |
| `selector-pseudo-class-disallowed-list` | `css/selector-do-not-negate-with-not` |
| `declaration-no-important` | `css/a11y-namespace-keyframes-and-respect-reduced-motion`. 전역 스타일시트에서만 허용합니다 |
| `media-feature-range-notation` | `css/layout-write-breakpoints-desktop-first`의 범위 표기. 표준 설정에 포함됩니다 |
| `no-descending-specificity` | 자손 기본 블록을 조상 규칙보다 앞에 둡니다. 표준 설정에 포함됩니다 |
| `comment-empty-line-before`, `comment-no-empty` | `comment/css-put-one-box-at-the-top-of-the-file`. `ignore`에 `"after-comment"`를 더해 줄마다 닫은 상자를 통과시킵니다. `comment-no-empty`는 상자의 빈 줄이 걸리므로 끕니다 |

`selector-disallowed-list`는 다음 세 컨벤션을 담당합니다.

- `css/ownership-use-foreign-classes-only-under-your-own-root`
- `css/selector-nest-dom-state-in-the-owning-block`
- `css/selector-use-classes-instead-of-element-selectors`

`no-duplicate-selectors`는 `css/selector-declare-each-class-in-one-block`과
`css/selector-do-not-group-classes-with-commas`의 단독 재선언을 담당합니다.
라이브러리 클래스 접두사 목록 하나를 두 규칙이 함께 씁니다.
`selector-class-pattern`은 목록의 접두사를 문법 검사에서 뺍니다.
`selector-disallowed-list`는 목록의 접두사로 시작하는 최상위 선택자를 막습니다.
라이브러리 클래스를 쓰면 그 라이브러리의 접두사를 목록에 더합니다.
목록에 없는 라이브러리 클래스는 문법 위반으로 걸리기 때문입니다.
`selector-max-combinators`와 `selector-max-type`은 넣지 않습니다.
개수만으로 우리 선택자와 라이브러리 경로를 구분할 수 없습니다.

### 도구 한계와 리뷰

| 대상 | 도구 한계 | 처리 |
| --- | --- | --- |
| 쉼표 묶음 자체 | `disallowInList`는 단독 재선언만 검사합니다 | `css/selector-do-not-group-classes-with-commas`로 판단합니다 |
| 최상위 요소 선택자 | `ownMarkupPatterns`는 `&`로 시작하는 형태만 검사합니다 | `selector-max-type`은 쓰지 않고 리뷰에서 확인합니다 |
| 파일별 소유자 하나, 다른 소유자 클래스의 블록 위치 | 다른 소유자의 블록 이름은 우리 문법과 같아 구분하지 못합니다 | 같은 블록 이름을 두 파일이 쓰는지는 `hooks/check-critical-rules.sh`가 검사합니다. 나머지는 리뷰에서 확인합니다 |
| 블록 이름에 넣은 레이어 이름 | `uiButton__root`도 문법에는 맞아 통과합니다 | 리뷰에서 확인합니다 |
| 앱 상태를 잡는 `data-*` 선택자 | 라이브러리도 `data-*`로 상태를 내므로 이름만으로는 구분하지 못합니다 | `css/selector-use-pseudo-classes-for-dom-owned-states`로 판단합니다 |
| 중첩 `@media`와 데스크톱 퍼스트 방향 | at-rule의 최상위 배치를 강제하지 못합니다 | `css/layout-group-breakpoints-at-the-file-bottom`으로 판단합니다 |
| 우리 마크업의 구조 선택자 | `:first-child`, `:nth-child()`는 클래스에도 붙습니다 | 표기만으로 구분하지 못해 리뷰에서 확인합니다 |
| 역할 이름, 승격 판단, 변형 노출, 포커스 대비 | 기계가 뜻을 판단하지 못합니다 | 리뷰에서 확인합니다 |

참고: [Stylelint 문서: 설정의 extends](https://stylelint.io/user-guide/configure/#extends),
[stylelint-config-standard: 확장하기](https://github.com/stylelint/stylelint-config-standard#extending-the-config),
[stylelint selector-disallowed-list](https://stylelint.io/user-guide/rules/selector-disallowed-list/).

**Correct (라이브러리 접두사 목록 하나로 우리 클래스 문법과 최상위 금지를 함께 정합니다):**

<<< ../examples/tooling-configure-stylelint-to-enforce-these-rules/01-correct.js
