---
layer: brief
---

# 코드 요소에 맞춘 master 안 레이어의 역할 이름

master 안 레이어는 코드 BEM 요소와 같은 Title Case 역할 이름(`Value`)이며 글 내용,
`Frame 12` 같은 기본 이름을 쓰지 않습니다.
인스턴스는 속성이나 부품 이름, SVG 경로는 `Vector`이고 이름과 글에 가운뎃점을 쓰지 않습니다.

이름은 코드 BEM 요소와 같은 말을 씁니다. `datePicker__value`는 `Value`, `orderTable__emptyState`는 `Empty State`입니다.
글 내용은 레이어 이름으로 두지 않습니다. 바뀌기 때문입니다.

| 레이어 | 이름 |
| --- | --- |
| 글자, 아이콘, 상자 | 역할 이름. `Label`, `Icon`, `Value`, `Placeholder`, `Box`, `Chevron` |
| master 안의 인스턴스 | 속성으로 내놓으면 그 속성 이름, 아니면 부품 이름 그대로 |
| 아이콘 안 SVG 경로 | `Vector` 그대로 둡니다 |
| Figma 기본 이름. `Frame 12`, `Rectangle 3` | 쓰지 않습니다 |

이름과 글에는 가운뎃점(`·`)을 쓰지 않습니다.
나열은 쉼표로, 경로는 `/`로 씁니다. `component/ui`, `_Matrix/Label`.

**Incorrect 1 (기본 이름과 글 내용이 레이어 이름으로 남습니다):**

```markdown
date-picker
  Size=Medium, Value=Filled, State=Default
    Frame 12
      2026-05-30
      Rectangle 3
      icon · calendar
        Vector
```

**Correct 1 (코드 요소와 같은 역할 이름을 붙입니다):**

```markdown
date-picker
  Size=Medium, Value=Filled, State=Default
    Box
      Value
      Icon
        Vector
```
