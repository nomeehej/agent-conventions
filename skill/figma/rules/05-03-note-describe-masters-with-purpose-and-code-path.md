---
layer: full
readWhen: 목차 카드를 쓸 때
---

# master 설명의 구성과 목차 카드의 상태 말

master 설명은 용도와 코드 경로 두 줄뿐이고, 코드에 없는 상태의 variant 설명은 `코드에 없는 제안.`으로 시작합니다.

아이콘 master(`icon/<이름>`)는 설명을 두지 않아도 됩니다. 이름이 코드 파일과 짝이기 때문입니다.

| master가 있는 부품의 카드 | 상태 말 |
| --- | --- |
| master 하나 | `N variants` |
| master 둘 이상 | `master N` |

master가 없는 코드 부품은 `코드에만 있음` 카드 안에 부품마다 한 줄로 적습니다.
카드는 1.4가 정합니다.

| `코드에만 있음` 카드 안의 부품 | 상태 말 |
| --- | --- |
| 다른 master에 합친 코드 부품 | `합침 → <부품>` |
| 예시로 옮긴 코드 부품 | `예시 → ❖ <부품>` |
| 그릴 화면이 없는 코드 부품 | `코드만` |
| master 없이 정해진 방식으로 그리는 코드 부품 | 그 방식 한 줄. `auto layout frame으로 그림` |
| 아직 그리지 않은 부품 | `준비 중` |

**Incorrect 1 (설명에 구현 세부와 이력을 늘어놓고 코드 경로가 없습니다):**

```markdown
date-picker 설명
  날짜를 선택하는 컴포넌트입니다. MUI DatePicker를 감싸며 value는 YYYY-MM-DD 문자열이고
  minDate, maxDate를 받습니다. 11-05 Error 추가, 11-06 Size 정리.

# ui 목차 카드
  date-picker      완료!
```

**Correct 1 (용도와 코드 경로만 쓰고 제안 variant와 목차 카드에 정해진 말을 씁니다):**

```markdown
date-picker 설명
  날짜 하나를 선택하는 입력
  src/component/ui/date-picker/date-picker.tsx

date-picker / Size=Medium, Value=Filled, State=Hover 설명
  코드에 없는 제안. select :hover 테두리와 같은 border/hover

# ui 목차 카드
  date-picker          30 variants
  코드에만 있음
    checkbox-button    합침 → checkbox
```
