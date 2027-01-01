---
layer: full
readWhen: 부품을 합치거나 그 카드를 고칠 때
---

# 같은 역할의 코드 부품을 master 하나로 통합

같은 역할의 코드 부품은 master 하나의 속성으로 합치고, 그리지 않는 부품은 ❖ 페이지 없이 목차의 `코드에만 있음` 카드에
적습니다.

| 코드 부품 | Figma |
| --- | --- |
| 같은 역할 둘. `checkbox`와 `checkbox-button` | master `checkbox` 하나. 차이는 `Label` 속성. `코드에만 있음` 카드의 줄 `합침 → checkbox` |
| 감싸기만 하는 부품. provider, `Suspense` 경계 | ❖ 페이지 없이 `코드에만 있음` 카드의 줄 `코드만` |
| 다른 부품의 조합 | 그 부품 ❖ 페이지의 예시 frame. `코드에만 있음` 카드의 줄 `예시 → ❖ <부품>` |

- 코드도 하나로 합쳐야 하면 그 master 옆 노란 노트로 알립니다.
  코드가 합쳐지면 노트를 지우고 `코드에만 있음` 카드에서 그 부품의 줄을 지웁니다.
  남은 줄이 없을 때만 카드도 지웁니다.
- 합친 코드 부품의 story는 자기 폴더 이름을 `title`의 끝 마디로 씁니다.
  design 링크는 합쳐진 master의 variant나 `examples/<부품>` 칸에 잇습니다.
- 카드의 상태 말은 5.3이 정합니다.

**Incorrect 1 (같은 역할의 코드 부품을 master 둘로 따로 그립니다):**

```markdown
❖ checkbox
  checkbox               Size × Checked × State

❖ checkbox-button
  checkbox-button        Size × Checked × State, 상자 옆 글자
```

**Correct 1 (master 하나에 속성으로 합치고 목차와 노트에 합친 사실을 남깁니다):**

```markdown
❖ checkbox
  checkbox               Size × Checked × State, Label + Label text
  _note / dated          checkbox-button을 Label 속성으로 합침. 코드도 하나로 합칠지 확인 요청
                         unknown 2026-11-06

# ui 목차
  checkbox               18 variants
  코드에만 있음
    checkbox-button      합침 → checkbox
    app-providers        코드만
```
