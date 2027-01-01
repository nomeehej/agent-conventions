---
layer: brief
---

# 상태와 반복되는 모양에만 쓰는 수정자

수정자는 앱이 켜고 끄는 상태, `variant` 프롭의 모양을 두 곳 이상에서 쓸 때, 두 소유자 이상이 같은 이름으로 쓰는
모양(먼저 쓴 쪽도 수정자로 바꿈)에만 씁니다.
한 곳의 여백, 배치 보정은 `__specSection` 같은 역할 이름의 요소 클래스로 적고, `:disabled`, `:checked`는 수정자로
만들지 않습니다.

```mermaid
flowchart LR
	q1{"앱이 켜고 끄는<br>상태인가?"} -- 아니요 --> q2{"두 곳 이상에서<br>반복되는 모양인가?"} -- 아니요 --> r3("역할 이름을 붙인<br>요소 클래스")
	q1 -- 예 --> r1("수정자")
	q2 -- 예 --> r2("수정자")
```

| 표현하려는 것 | 판정 |
| --- | --- |
| 앱이 켜고 끄는 상태 | 항상 수정자로 씁니다. `--active`, `--selected`, `--error`, `--expanded`, `--current` |
| 브라우저가 부여하는 `:disabled`, `:checked` | 수정자로 만들지 않습니다. 4.5를 따릅니다 |
| 지금 추가하는 소유자까지 합쳐 같은 수정자 이름을 쓰는 소유자가 둘 이상임 | 허용합니다. 반복되는 모양이기 때문입니다. 먼저 쓰던 소유자의 요소 클래스도 같은 수정자로 바꿉니다. `--dense`, `--compact`, `--horizontal` |
| `variant` 프롭이 정하는 모양을 두 곳 이상에서 사용함 | 소유자 수와 무관하게 수정자로 씁니다 |
| 위 조건에 맞지 않는 한 곳의 보정 | 요소 클래스로 씁니다. `--compactTop`, `--marginLeft0`, `--alignRight` 같은 수정자는 만들지 않습니다 |

두 번째 소유자가 같은 이름을 쓰기 전까지는 요소 클래스로 두었다가 쓰는 시점에 수정자로 바꿉니다.

참고: [BEM 문서: 수정자는 블록의 모양, 상태, 동작을 정합니다](https://bem.info/en/methodology/css/#modifiers),
[BEM FAQ: 수정자와 믹스 선택](https://bem.info/en/methodology/faq/#a-modifier-or-a-mix-which-one-should-i-create).

**Incorrect 1 (한 화면만 고치려고 수정자를 붙입니다):**

```tsx
<div className={clsx("productDetailPage__section", "productDetailPage__section--compactTop")} />
```

```tsx
<div className={clsx("productDetailPage__aside", "productDetailPage__aside--marginLeft0")} />
```

**Correct 1 (한 곳의 보정은 역할 이름을 붙인 요소 클래스로 분리합니다):**

```tsx
<div className={clsx("productDetailPage__specSection")} />
```

```tsx
<div className={clsx("productDetailPage__metaAside")} />
```

**Correct (상태와 반복되는 모양만 수정자로 씁니다):**

```tsx
<div className={clsx("table__root", isDense && "table__root--dense")} />
```

```tsx
<div className={clsx("productsPage__row", isSelected && "productsPage__row--selected")} />
```
