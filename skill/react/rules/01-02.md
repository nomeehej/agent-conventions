---
layer: brief
checkedBy: `check.ts --rule 1.2`(컴포넌트 이름과 파일 이름, 레이어 접두사, 역할 낱말 하나, `NiceModal`의 `-modal`, `component/`의 `-page`)
---

# 심볼 이름을 따르는 컴포넌트 파일 이름

파일 이름은 컴포넌트 이름의 kebab-case이며 `ui-` 같은 레이어 접두사를 붙이지 않습니다.
진입 파일이 아닌 컴포넌트는 `panel`처럼 역할 낱말 하나로 짓지 않고, `Page` 접미사는 화면 진입에만 붙입니다.
로딩 대체 화면, 모달, 새 창은 `-skeleton`, `-modal`, `-window`로 끝냅니다.

레이어는 폴더로 드러나기 때문에 파일 이름과 심볼에 `ui-`, `Wg` 같은 접두사를 붙이지 않습니다.

## 이름 형태

| 대상 | 파일 | 심볼 | CSS 블록 이름 |
| --- | --- | --- | --- |
| `ui` | `component/ui/button/button.tsx` | `Button` | `button` |
| `widget` | `component/widget/chart-card/chart-card.tsx` | `ChartCard` | `chartCard` |
| 합성 부품 | `component/widget/profile-dialog/profile-dialog-header.tsx` | `ProfileDialogHeader` | 진입 파일의 `profileDialog`. 스타일도 진입 파일의 `.css` |
| 화면 | `page/orders/orders-page.tsx` | `OrdersPage` | `ordersPage` |
| 화면 안 컴포넌트 | `page/product-detail/product-table-section.tsx` | `ProductTableSection` | `productTableSection` |
| 라우트 프레임 | `page/(main)/main-frame.tsx` | `MainFrame` | `mainFrame` |

| 대상 | 표기 |
| --- | --- |
| 파일, 심볼 | 진입 파일 여부와 관계없이 `_`를 붙이지 않습니다. 동반 `.css`도 컴포넌트 파일과 같은 이름을 씁니다 |
| 이름 끝의 `Page` | 라우터가 연결하는 화면 진입에만 붙입니다. 화면 폴더의 다른 컴포넌트에는 붙이지 않습니다 |
| 라이브러리와 같은 이름 | 라이브러리 쪽을 `import {Button as MuiButton}`처럼 라이브러리 이름을 앞에 붙인 별칭으로 가져옵니다 |
| 데이터 타입과 같은 이름 | 컴포넌트 쪽에 역할 낱말을 더해 `ProductSummarySection`처럼 짓습니다 |

## 진입 파일이 아닌 컴포넌트의 이름

폴더 안의 다른 컴포넌트는 이름만 보고 무엇인지 알 수 있게 짓습니다.

| 이름의 형태 | 판정 |
| --- | --- |
| 역할 낱말 하나만 씀 | `header`, `item`, `panel`은 쓰지 않습니다 |
| 무엇에 속하는지 앞에 적음 | `table-col`, `chat-message`, `disruptor-guide-modal`처럼 짓습니다 |
| 소유자 이름을 앞에 붙임 | 뜻을 만드는 방법 중 하나입니다. 필수는 아닙니다 |

| 컴포넌트 | 이름 끝 | 예 |
| --- | --- | --- |
| 로딩 대체 화면 | `-skeleton` | `product-summary-skeleton` |
| 모달 | `-modal` | `disruptor-guide-modal` |
| 새 창 내용 | `-window` | `driver-stats-window` |
| 경계 아래 내용물, 오류 대체 화면 | 고정 접미사가 없습니다. 보여 주는 내용으로 이름을 짓습니다 | — |

## 관련 규칙

- 1.1: 레이어 판정
- 1.3: 진입 파일의 기준

참고: [Angular 스타일 가이드: 파일 이름은 안의 식별자를
따릅니다](https://angular.dev/style-guide#match-file-names-to-the-typescript-identifier-within).

**Incorrect 1 (심볼이 파일 이름과 다릅니다):**

```tsx
// page/product-detail/product-table-section.tsx
export const ProductTable = (props: ProductTableProps) => {
	return <section className={clsx("productTableSection__root")}>{props.children}</section>;
};
```

**Correct 1 (심볼을 파일 이름과 맞춥니다):**

```tsx
// page/product-detail/product-table-section.tsx
export const ProductTableSection = (props: ProductTableSectionProps) => <section className={clsx("productTableSection__root")}>{props.children}</section>;
```

**Incorrect 2 (폴더로 이미 드러난 레이어를 파일 이름과 심볼에 되풀이합니다):**

```tsx
// component/ui/button/ui-button.tsx
export const UiButton = (props: UiButtonProps) => {
	return <button type="button">{props.children}</button>;
};
```

**Correct 2 (레이어는 폴더에 맡기고 파일 이름과 심볼에는 컴포넌트 이름만 씁니다):**

```tsx
// component/ui/button/button.tsx
export const Button = (props: ButtonProps) => <button type="button">{props.children}</button>;
```

**Incorrect 3 (역할 낱말 하나로 지어 무엇의 컴포넌트인지 알 수 없습니다):**

```text
component/widget/chatbot/
├── chatbot.tsx      # Chatbot. 진입
├── launcher.tsx     # Launcher. 닫혀 있을 때만 렌더하고 열기 훅이 있음
├── panel.tsx        # Panel. Suspense 아래 내용물
├── item.tsx         # Item. 여러 번 렌더하고 항목마다 툴팁 상태가 있음
└── modal.tsx        # Modal. NiceModal.create
```

**Correct 3 (이름만 보고 뜻을 알 수 있게 짓고 소유자 이름은 필요할 때만 넣습니다):**

```text
component/widget/chatbot/
├── chatbot.tsx                 # Chatbot. 진입
├── chatbot-launcher.tsx        # ChatbotLauncher. 닫혀 있을 때만 렌더하고 열기 훅이 있음
├── chat-panel.tsx              # ChatPanel. Suspense 아래 내용물
├── chat-message.tsx            # ChatMessage. 여러 번 렌더하고 메시지마다 툴팁 상태가 있음
└── history-modal.tsx           # HistoryModal. NiceModal.create. history가 뜻을 만들어 소유자 이름이 필요 없음
```
