---
title: Name Stories After Figma Property Values
titleKo: Figma 속성 값을 따르는 story export 이름
impact: HIGH
impactDescription: story 이름, Figma variant, 테스트 이름이 한 낱말이라 어긋난 상태를 이름 대조로 찾습니다
appliesWhen:
  - story export를 추가하거나 이름을 바꿀 때
  - Figma 속성 값이나 `examples` 칸 이름이 바뀌었을 때
tags: file, naming, figma, export
---

## Name Stories After Figma Property Values

**Impact: HIGH (story 이름, Figma variant, 테스트 이름이 한 낱말이라 어긋난 상태를 이름 대조로 찾습니다)**

export 이름은 그 story가 보여 주는 Figma 속성 값을 PascalCase로 씁니다(`Value=Placeholder` → `Placeholder`).
export 이름은 story id와 story 테스트 이름이 됩니다.

### 판단 기준

첫 story는 meta `args`의 기본값으로 렌더하는 story입니다.
Figma 기본 variant는 코드 기본 프롭과 다를 수 있습니다.
set의 왼쪽 위 variant가 Figma 기본이기 때문입니다.

| story | export 이름 |
| --- | --- |
| 값 둘을 합친 story | Figma 속성 차례대로 값을 잇습니다(`PlaceholderError`) |
| Figma `examples` 칸의 모습 | 칸 이름을 그대로 씁니다 |
| 첫 story. 같은 축의 다른 story와 갈리는 값에 낱말이 있음 | 갈리는 값(`Filled`)으로 부릅니다 |
| 첫 story. 갈리는 값이 꺼진 boolean이거나 주지 않은 프롭이라 낱말이 없음 | 다른 story의 반대 낱말로 부릅니다. `Busy`의 첫 story는 `Idle`이고 `Long`의 첫 story는 `Short`입니다. 반대 낱말은 컴포넌트의 코드와 주석에 있는 낱말을 먼저 씁니다 |
| 속성 값도 `examples` 칸 이름도 없는 컴포넌트의 하나뿐인 story | 갈리는 값이 없어 `Default`로 부릅니다. 둘째 story를 더할 때 첫 story의 이름을 갈리는 값으로 바꿉니다 |

### 이름 교정

| 이름 | 처리 |
| --- | --- |
| Figma 값과 다른 낱말(`Default`, `Empty`, `WithError`) | Figma 값(`Filled`, `Placeholder`, `Error`)으로 바꿉니다 |
| story가 하나뿐인 컴포넌트의 `Default` | 둘째 story를 더하기 전까지 그대로 둡니다 |
| 값에 낱말이 없는 첫 story의 `Default`, `NotBusy` | 다른 story의 반대 낱말(`Idle`)로 바꿉니다 |
| `name`으로 바꾼 표시 이름 | 두지 않습니다. story id의 근거는 export 이름 하나입니다 |
| JavaScript 전역과 겹치는 값(`Error`) | 지역 이름만 바꾸고 `export {ErrorStory as Error}`로 내보냅니다 |

참고: [Storybook 문서: story 고유 링크](https://storybook.js.org/docs/configure/user-interface/sidebar-and-urls).

**Incorrect 1 (Figma에 없는 낱말로 기본 story와 상태 story를 부릅니다):**

<<< ../examples/file-name-stories-after-figma-property-values/01-incorrect.stories.tsx

**Correct 1 (Figma 속성 값을 그대로 export 이름으로 씁니다):**

<<< ../examples/file-name-stories-after-figma-property-values/02-correct.stories.tsx

**Correct (속성 값이 없어 story가 하나뿐인 컴포넌트는 `Default`로 부릅니다):**

<<< ../examples/file-name-stories-after-figma-property-values/03-correct.stories.tsx

**Correct (갈리는 값에 낱말이 없는 첫 story는 다른 story의 반대 낱말로 부릅니다):**

<<< ../examples/file-name-stories-after-figma-property-values/04-correct.stories.tsx
