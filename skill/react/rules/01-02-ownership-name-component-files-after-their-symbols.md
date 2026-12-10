---
title: Name Component Files After Their Symbols
titleKo: 컴포넌트 파일 이름은 심볼 이름을 따릅니다
impact: MEDIUM
impactDescription: 파일 이름, 심볼, CSS 블록 이름이 한 이름으로 이어집니다
appliesWhen:
  - 컴포넌트 파일이나 심볼 이름을 새로 지을 때
  - 컴포넌트 파일을 다른 레이어나 소유자 폴더로 옮길 때
  - 진입 파일이 아닌 컴포넌트의 이름을 짓거나 바꿀 때
reviewWith: ownership-layer-component-boundaries, typescript/naming-use-consistent-file-and-symbol-naming
tags: ownership, naming
---

## Name Component Files After Their Symbols

**Impact: MEDIUM (파일 이름, 심볼, CSS 블록 이름이 한 이름으로 이어집니다)**

파일 이름은 내보내는 컴포넌트 이름을 kebab-case로 옮겨 씁니다.
파일 이름과 심볼에 `ui-`, `Wg` 같은 레이어 접두사를 붙이지 않습니다.
레이어는 폴더로 드러나기 때문입니다.
레이어 판정은 `ownership-layer-component-boundaries`를 따릅니다.

### 이름 형태

| 대상 | 파일 | 심볼 | CSS 블록 이름 |
| --- | --- | --- | --- |
| `ui` | `component/ui/button/button.tsx` | `Button` | `button` |
| `widget` | `component/widget/chart-card/chart-card.tsx` | `ChartCard` | `chartCard` |
| 합성 부품 | `component/widget/profile-dialog/profile-dialog-header.tsx` | `ProfileDialogHeader` | 진입 파일의 `profileDialog`. 스타일도 진입 파일의 `.css` |
| 화면 | `page/orders/orders-page.tsx` | `OrdersPage` | `ordersPage` |
| 화면 안 컴포넌트 | `page/product-detail/product-table-section.tsx` | `ProductTableSection` | `productTableSection` |
| 라우트 프레임 | `page/(main)/main-frame.tsx` | `MainFrame` | `mainFrame` |

`Page`는 라우터가 연결하는 화면 진입에만 붙이고 화면 폴더의 다른 컴포넌트에는 붙이지 않습니다.

| 대상                    | 표기                                                                                               |
|-------------------------|----------------------------------------------------------------------------------------------------|
| 파일, 심볼              | 진입 파일 여부와 관계없이 `_`를 붙이지 않습니다. 동반 `.css`도 컴포넌트 파일과 같은 이름을 씁니다  |
| 라이브러리와 같은 이름  | 라이브러리 쪽을 `import {Button as MuiButton}`처럼 라이브러리 이름을 앞에 붙인 별칭으로 가져옵니다 |
| 데이터 타입과 같은 이름 | 컴포넌트 쪽에 역할 낱말을 더해 `ProductSummarySection`처럼 짓습니다                                |

### 진입 파일이 아닌 컴포넌트의 이름

폴더 안의 다른 컴포넌트는 이름만 보고 무엇인지 알 수 있게 짓습니다.

| 이름               | 예                                                   |
|--------------------|------------------------------------------------------|
| 역할 낱말 하나만   | `header`, `item`, `panel`은 안 됨                    |
| 무엇의 것인지 앞에 | `table-col`, `chat-message`, `disruptor-guide-modal` |

소유자 이름을 앞에 붙이는 것도 뜻을 만드는 방법 중 하나입니다.
다만 필수는 아닙니다.

| 컴포넌트 | 이름 끝 | 예 |
| --- | --- | --- |
| 로딩 대체 화면 | `-skeleton` | `product-summary-skeleton` |
| 모달 | `-modal` | `disruptor-guide-modal` |
| 새 창 내용 | `-window` | `driver-stats-window` |

경계 아래 내용물과 오류 대체 화면은 보여 주는 내용으로 이름을 짓습니다.
고정 접미사는 없습니다.
진입 파일의 기준은 `ownership-place-owner-files-in-role-folders`를 따릅니다.

참고: [Angular 스타일 가이드: 파일 이름은 안의 식별자를
따른다](https://angular.dev/style-guide#match-file-names-to-the-typescript-identifier-within).

**Incorrect 1 (심볼이 파일 이름과 다릅니다):**

<<< ../examples/ownership-name-component-files-after-their-symbols/01-incorrect.tsx

**Correct 1 (심볼을 파일 이름과 맞춥니다):**

<<< ../examples/ownership-name-component-files-after-their-symbols/02-correct.tsx

**Incorrect 2 (폴더로 이미 드러난 레이어를 파일 이름과 심볼에 되풀이합니다):**

<<< ../examples/ownership-name-component-files-after-their-symbols/03-incorrect.tsx

**Correct 2 (레이어는 폴더에 맡기고 파일 이름과 심볼에는 컴포넌트 이름만 씁니다):**

<<< ../examples/ownership-name-component-files-after-their-symbols/04-correct.tsx

**Incorrect 3 (역할 낱말 하나로 지어 무엇의 컴포넌트인지 알 수 없습니다):**

<<< ../examples/ownership-name-component-files-after-their-symbols/05-incorrect.txt

**Correct 3 (이름만 보고 뜻을 알 수 있게 짓고 소유자 이름은 필요할 때만 넣습니다):**

<<< ../examples/ownership-name-component-files-after-their-symbols/06-correct.txt
