---
title: Reuse Project Components Before Writing New Markup
titleKo: 새 마크업보다 저장소 컴포넌트 우선 사용
impact: CRITICAL
impactDescription: 디자인 파일의 컴포넌트 정리 상태와 무관하게 화면이 저장소의 동작, 상태, 접근성을 물려받습니다
appliesWhen:
  - Figma 화면의 표, 탭, 페이지네이션, 입력, 버튼, 배지를 마크업으로 새로 만들 때
  - `get_design_context`가 준 JSX를 화면 파일에 옮길 때
reviewWith: css/ownership-change-other-owners-through-their-api, react/strategy-avoid-boolean-prop-proliferation
tags: transcription, components, reuse
---

## Reuse Project Components Before Writing New Markup

**Impact: CRITICAL (디자인 파일의 컴포넌트 정리 상태와 무관하게 화면이 저장소의 동작, 상태, 접근성을 물려받습니다)**

Figma 레이어가 컴포넌트로 정리돼 있든 아니든 화면에 보이는 표, 탭, 버튼은 대부분 저장소에 이미 있습니다.
요소마다 아래 차례로 대응물을 찾고 대응된 요소는 스크린샷의 모양에 맞춰 설정만 합니다.

### 대응물 찾는 차례

```mermaid
flowchart LR
	q1{"저장소 ui, widget에<br>있는가?"} -- 아니요 --> q2{"UI 라이브러리에<br>있는가?"} -- 아니요 --> r3("새 마크업을 만들고<br>대응표에 이유를 적음")
	q1 -- 예 --> r1("그 컴포넌트를 설정")
	q2 -- 예 --> r2("ui 래퍼를 먼저 만들고<br>그 래퍼를 설정")
```

1. 저장소의 `ui`, `widget` 컴포넌트에서 찾습니다.
2. 프로젝트가 쓰는 UI 라이브러리 컴포넌트에서 찾습니다. `@mui/material`의 `Tabs`, `Pagination`, `TextField` 등입니다.
   1번에 래퍼가 없는 라이브러리 컴포넌트는 화면에서 바로 쓰지 않고 `ui` 래퍼를 먼저 만든 뒤 그 래퍼를 설정합니다.
3. 둘 다 없을 때만 새 마크업을 만듭니다.
   새로 만든 요소와 이유를 보고의 컴포넌트 대응표에 적습니다.

`get_code_connect_map`을 화면 프레임에 한 번 부르면 이미 매핑된 컴포넌트를 적은 비용으로 확인합니다.
응답이 비어 있어도 대응물 찾는 차례는 같습니다.

### 작은 모양 차이

| 차이 | 처리 |
| --- | --- |
| 간격, 색처럼 컴포넌트가 여는 값 | 프롭이나 클래스 주입 지점으로 맞춥니다 |
| 컴포넌트가 열지 않는 내부 모양 | 컴포넌트를 복제하지 않고 차이를 보고하거나 컴포넌트 쪽 변경을 제안합니다 |
| 같은 차이가 여러 화면에서 반복됨 | 컴포넌트에 변형을 추가하자고 제안합니다 |

### 관련 규칙

- `react/typing-narrow-library-wrapper-contracts`: 래퍼의 프롭 범위
- `read-call-design-context-only-on-small-unmatched-nodes`: `get_design_context`를 부르는 기준

참고: [Figma 문서: 사용자 지정 규칙](https://developers.figma.com/docs/figma-mcp-server/add-custom-rules/#output-rules),
[Figma 문서: Code Connect 연동](https://developers.figma.com/docs/figma-mcp-server/code-connect-integration/).

**Incorrect 1 (`get_design_context`가 준 `div` 격자를 표로 씁니다):**

<<< ../examples/transcription-reuse-project-components-before-new-markup/01-incorrect.tsx

**Correct 1 (저장소 표 컴포넌트에 컬럼과 행을 넘깁니다):**

<<< ../examples/transcription-reuse-project-components-before-new-markup/02-correct.tsx
