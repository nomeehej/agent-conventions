---
layer: full
readWhen: 값을 더하거나 master를 나눌 때
---

# 행렬의 오와 열을 깨는 상태의 master 분리

크기나 구조가 행렬을 깨는 상태만 `<상태>-<부품>` master로 빼고, 축이 독립이면 variant가 많아도 한 set입니다.

`button`은 `Color` × `Variant` × `Size` × `State` 135개입니다.
공식 `figma-generate-library`의 variant 30개 상한은 따르지 않습니다.

| 새 값 | 처리 |
| --- | --- |
| 같은 칸 크기와 구조에 들어감 | 기존 set의 축에 값을 더합니다 |
| 그 값만 크기나 구조가 다름. 스피너로 폭이 바뀌는 제출 중 버튼 | 따로 master로 뺍니다. 이름은 `<상태>-<부품>`. `loading-button` |
| 다른 축의 일부와만 어울림 | 쓰지 않는 조합은 만들지 않습니다 |

뺀 master는 본 master와 같은 섹션에 두고 축 이름과 값은 본 master와 같게 씁니다.
코드에서는 본 부품의 프롭이라 `loading-button` 폴더를 만들지 않습니다.
설명의 코드 경로에는 본 부품의 경로를 적습니다.

**Incorrect 1 (폭이 다른 Loading을 같은 set에 넣어 열이 어긋납니다):**

```markdown
❖ button
  Section  button
    button   Color × Variant × Size × State(Default, Hover, Focus, Pressed, Loading, Disabled)  162
             Loading 칸만 스피너로 폭이 24 늘어 열이 어긋남
```

**Correct 1 (Loading만 `loading-button`으로 빼고 `button`은 한 set으로 둡니다):**

```markdown
❖ button
  Section  button
    button           Color × Variant × Size × State(Default, Hover, Focus, Pressed, Disabled)  135
    loading-button   Color × Variant × Size  27
    _labels / button
    _labels / loading-button
    _header
```
