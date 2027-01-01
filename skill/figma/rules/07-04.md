---
layer: full
readWhen: 코드 부품을 master로 그릴 때
---

# 코드와 story 측정에 근거한 master 속성 도출

코드 부품은 story마다 상태별 계산 스타일을 재고 속성과 토큰 대응을 spec에 남긴 뒤 그리며,
스크린샷으로 짐작하지 않습니다.

코드 부품을 master로 그릴 때는 아래 차례로 근거를 모은 뒤 그립니다.
부품마다 spec 문서 하나에 근거를 남기고 그 문서대로 스크립트를 짭니다.

| 차례 | 할 일 | spec에 남기는 것 |
| --- | --- | --- |
| 1 | 코드를 읽습니다. 프롭스 타입과 기본값, CSS, story, 사용처 | 코드 |
| 2 | story마다 상태별 계산 스타일과 크기를 잽니다. hover는 마우스를 올리고 focus는 포커스를 줍니다 | 측정 |
| 3 | 프롭은 속성으로, 빠진 상태는 제안으로 설계합니다 | 속성 설계. 코드에 있는 것과 제안, variant 수 |
| 4 | 잰 값을 기존 변수 이름에 대응시키고 없으면 새 토큰 목록에 올립니다 | 토큰 대응 |
| 5 | 레이어 구조, 조립할 master, 예시, story와 Figma 대응을 정합니다 | 레이어 구조, 조립, 예시, story → Figma |
| 6 | `use_figma` 스크립트로 그립니다 | 노트, 위험과 확인할 것 |

- 제안 상태의 표시는 3.3이 정합니다.
- 새 토큰 목록은 7.2가 정합니다.
- Figma가 먼저인 부품은 위 표의 차례를 거꾸로 밟지 않습니다.
  master에서 코드로 가는 길은 11.4가 정합니다.

**Incorrect 1 (스크린샷 하나로 짐작해 기본 상태만 그립니다):**

```markdown
# select

- Storybook 스크린샷 보고 그림
- Size Medium 하나, State Default 하나
- 테두리 #ccc
```

**Correct 1 (코드와 측정에서 축과 값을 끌어내 spec에 근거를 남깁니다):**

```markdown
# select

## 코드

- `src/component/ui/select/select.tsx`, 프롭 `size`(small, medium), `value`, `options`
- 사용처 7곳, 모두 `size="medium"`

## 측정

| story | 높이 | 테두리 | 글자 |
| --- | --- | --- | --- |
| Placeholder | 34 | #ced4da | 14/400 #adb5bd |
| Filled | 34 | #ced4da | 14/400 #495057 |
| OpenWithManyOptions | 34 | #2e3f5e | 14/400 #495057, 메뉴 최대 높이 320 |

## 속성 설계

- 코드에 있는 것: Size(Small, Medium) × Value(Placeholder, Filled), State Default
- 제안: Size Large, State Hover, Focus, Disabled
- variant 3 × 2 × 4 = 24, 열린 메뉴는 예시 칸

## 토큰 대응

- #ced4da → border/control, #2e3f5e → border/primary-active, #495057 → text/normal, #adb5bd → text/placeholder
- NEW color/border/hover = cool-gray/20 [STROKE_COLOR] — 제안 Hover 테두리

## story → Figma

- Placeholder → Size=Medium, Value=Placeholder, State=Default
- OpenWithManyOptions → 예시 칸 OpenWithManyOptions
```
