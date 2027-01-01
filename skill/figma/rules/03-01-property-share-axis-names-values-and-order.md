---
layer: full
readWhen: 속성 이름, 값을 정할 때
---

# 모든 master 공통의 variant 속성 이름, 값, 순서

variant 속성은 종류 → `Size` → 내용 → `State` 순서이며 모든 master가 같은 이름과 값을 Title Case로 씁니다.

variant 이름도 이 순서로 적습니다. `Color=Primary, Variant=Fill, Size=Medium, State=Default`.

| 속성 | 값과 순서 |
| --- | --- |
| `Color` | `Primary`, `Neutral`, `Danger` |
| `Severity` | `Success`, `Info`, `Warning`, `Error`. 상태를 알리는 부품만 씁니다 |
| `Variant` | `Fill`, `Outline`, `Text`. 연한 바탕은 `Soft` |
| `Size` | `Small`, `Medium`, `Large`. 작은 것부터 둡니다 |
| 내용 | 부품마다 정합니다. 입력 부품은 `Value`(`Placeholder`, `Filled`) |
| `State` | `Default`, `Hover`, `Focus`, `Pressed`, `Open`, `Error`, `Loading`, `Disabled` 가운데 해당하는 것을 이 순서로 |

- 순서의 종류 위치에는 `Color`, `Severity`, `Variant`, `Type` 가운데 그 부품이 쓰는 속성만 둡니다.
- 입력 부품(`text-field`, `select`, `date-picker`)은 같은 축 `Size` × `Value` × `State`를 씁니다.
- 값 순서를 바로잡는 방법은 7.3이 정합니다.
- 값이 코드로 가는 길은 11.4가 정합니다.

참고: [Figma 도움말: 컴포넌트 속성](https://help.figma.com/hc/en-us/articles/5579474826519).

**Incorrect 1 (부품마다 속성 이름, 값 표기, 순서가 다릅니다):**

```markdown
button        Style=Primary, Type=Contained, State=Normal, Size=M
select        size=medium, status=disabled
date-picker   State=Error, Size=Medium, Value=Empty
text-field    Size=Large, Value=Filled, State=Hovered
```

**Correct 1 (모든 master가 같은 이름과 값을 종류 → `Size` → 내용 → `State` 순서로 씁니다):**

```markdown
button        Color=Primary, Variant=Fill, Size=Medium, State=Default
select        Size=Medium, Value=Placeholder, State=Disabled
date-picker   Size=Medium, Value=Placeholder, State=Error
text-field    Size=Large, Value=Filled, State=Hover
```
