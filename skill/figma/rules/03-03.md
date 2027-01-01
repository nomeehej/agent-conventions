---
layer: full
readWhen: 제안 값을 정할 때
---

# 코드에 없는 상태의 제안 작성과 표시

코드에 없는 상태와 크기도 기존 변수로 그리고, variant 설명은 `코드에 없는 제안.`으로 시작해 근거를 적습니다.

값은 코드의 비슷한 표현과 기존 변수에서 선택하고 새 값을 지어내지 않습니다.

| 상태 | 값을 선택하는 곳 |
| --- | --- |
| Hover | 코드에서 비슷한 부품의 `:hover` 표현. 테두리 색, 링 효과 |
| Focus | 코드의 `:focus-visible` 링 |
| Disabled | 기존 disabled 변수 |
| 화면이 쓰지 않는 크기 | 같은 묶음 부품의 같은 `Size` 높이 |

- 맞는 변수가 없으면 새 변수를 7.2의 목록에 올립니다.
- GUI 담당 디자이너의 확인이 필요하면 노란 노트로 묻습니다.
- 제안을 코드에 구현할지는 11.4가 정합니다.

**Incorrect 1 (제안 표시 없이 코드에 없는 새 색으로 Hover를 그립니다):**

```markdown
date-picker / Size=Medium, Value=Filled, State=Hover
  설명       (없음)
  Box 테두리  #7c4dff
```

**Correct 1 (기존 변수로 그리고 variant 설명에 제안과 근거를 적습니다):**

```markdown
date-picker / Size=Medium, Value=Filled, State=Hover
  설명       코드에 없는 제안. select :hover 테두리와 같은 border/hover
  Box 테두리  border/hover

date-picker / Size=Medium, Value=Filled, State=Disabled
  설명       코드에 없는 제안. text-field disabled와 같은 bg/disabled, text/disabled
  Box 칠하기  bg/disabled
  Value 글자  text/disabled
```
