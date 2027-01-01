---
layer: full
readWhen: 페이지, master를 만들거나 이름, 순서를 바꿀 때
---

# 코드 부품 폴더 이름과 같은 ❖ 페이지와 master 이름

❖ 페이지, master, Storybook title 끝 마디는 코드 부품 폴더 이름(kebab-case)과 같습니다.
`icon/<이름>`, `<상태>-<부품>` master는 예외입니다.

같은 이름이 이어지므로 Figma, 코드, story를 이름 대조만으로 잇습니다.

| 위치 | 이름 |
| --- | --- |
| Figma 페이지 | `❖ date-picker` |
| master | `date-picker` |
| 코드 폴더 | `src/component/ui/date-picker/` |
| Storybook title | `component/ui/date-picker` |
| 아이콘 | 페이지 `❖ icon`(`# foundation` 묶음), master `icon/pin`. 코드는 `src/asset/icon/pin.svg`. 코드 부품이 아니라 `asset/icon/`의 파일과 짝이라 위 이름 규칙의 예외입니다 |
| 상태만 따로 뺀 master | 페이지 `❖ button`, master `loading-button`. 코드에서는 `button`의 `loading` 프롭이고 같은 이름의 폴더가 없어 위 이름 규칙의 예외입니다 |

- 페이지는 표지 → 안내 → foundation → `ui` → `widget` → utility 차례로 둡니다.
- `ui`, `widget` 묶음 안은 이름 순이라 코드 폴더 목록, Storybook 사이드바와 순서가 같습니다.
- 코드 이름을 바꾸면 페이지와 master 이름도 같은 릴리스에서 바꿉니다.
- ❖ 페이지를 만들면 같은 묶음의 `#` 목차에 그 부품의 카드도 함께 만듭니다. 이름을 바꾸면 카드 이름도 바꿉니다.

참고: [Storybook 문서: 이름과 계층](https://storybook.js.org/docs/writing-stories/naming-components-and-hierarchy).

**Incorrect 1 (PascalCase와 띄어 쓴 이름이 섞이고 `ui`, `widget` 순서가 엉킵니다):**

```markdown
★ Cover
¶ Read me
---
# ui
❖ Button
❖ Order Table
❖ DatePicker
❖ Select Box
❖ checkbox
```

**Correct 1 (코드 폴더 이름 그대로 묶음별 이름 순으로 둡니다):**

```markdown
★ Cover
¶ Read me
¶ Changelog
---
# foundation
∷ color
∷ typography
❖ icon
---
# ui
❖ button
❖ checkbox
❖ date-picker
❖ select
❖ text-field
---
# widget
❖ order-table
❖ profile-dialog
---
✱ utility
```
