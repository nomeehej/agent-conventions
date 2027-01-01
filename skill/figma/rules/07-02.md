---
layer: full
readWhen: 일을 나누거나 새 변수가 필요할 때
---

# 한 담당이 한 번에 하나씩 하는 Figma 쓰기

Figma 쓰기는 한 담당이 하나씩 하고 분석만 나눠 합니다.
새 변수와 스타일은 `NEW` 목록으로 모아 먼저 만듭니다.

분석은 부품마다 나눠 동시에 해도 됩니다.
새 변수와 스타일은 부품마다 만들지 않고 한 줄에 하나씩 목록으로 모읍니다.
목록 형식은 `NEW color/<이름> = <primitive 이름이나 #RRGGBB> [scope] — 이유`입니다.

| 단계 | 누가 | Figma |
| --- | --- | --- |
| 분석. 코드, 측정, 속성 설계, 토큰 대응 | 부품마다 따로, 동시에 | 읽기만 합니다 |
| 새 변수, 스타일 만들기 | 한 담당 | 목록을 한 번에 만듭니다 |
| master 그리기 | 한 담당 | 부품 하나씩 차례로 씁니다 |

분석을 맡은 쪽은 자기 부품의 ❖ 페이지 밖을 고치지 않고 페이지, 변수, 스타일을 지우지 않습니다.
쓰기가 끝나면 바뀐 섹션의 스크린샷을 Storybook 모습과 대조합니다.

**Incorrect 1 (부품마다 담당이 동시에 쓰고 각자 비슷한 변수를 만듭니다):**

```markdown
담당 A  select 그리기       use_figma 동시 실행, color/select-hover 새로 만듦
담당 B  date-picker 그리기  use_figma 동시 실행, color/hover-border 새로 만듦
담당 C  text-field 그리기   use_figma 동시 실행, ❖ select 페이지 행렬을 다시 깖
```

**Correct 1 (새 토큰을 목록으로 모아 먼저 만들고 부품은 한 담당이 차례로 그립니다):**

```markdown
## 분석 (동시에, 읽기만)

| 부품 | master | variant | 제안 상태 |
| --- | --- | --- | --- |
| select | select, .select/option | 24 | Hover, Focus, Disabled |
| date-picker | date-picker, .date-picker/calendar | 30 | Hover, Focus, Disabled |

## 새 토큰

NEW color/border/hover = cool-gray/20 [STROKE_COLOR] — select, date-picker 제안 Hover 테두리
NEW color/bg/disabled = gray/10 [FRAME_FILL, SHAPE_FILL] — 입력 부품 제안 Disabled 바탕

## 쓰기 (한 담당, 차례로)

1. 새 토큰 두 개
2. ❖ select
3. ❖ date-picker
```
