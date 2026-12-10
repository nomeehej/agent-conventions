---
title: Call get_design_context Only on Small Unmatched Nodes
titleKo: `get_design_context`는 대응물이 없는 작은 노드에만 부릅니다
impact: CRITICAL
impactDescription: 가장 비싼 도구의 비용이 디자인 파일의 정리 상태를 따라 불어나지 않게 막습니다
appliesWhen:
  - 스크린샷과 메타데이터에서 본 요소의 저장소 대응물을 찾을 때
  - `get_design_context`를 부르거나 그 대상 노드를 선택할 때
  - `get_design_context` 응답이 코드 대신 메타데이터로 오거나 성기다고 알릴 때
tags: mcp, budget, design-context
---

## Call get_design_context Only on Small Unmatched Nodes

**Impact: CRITICAL (가장 비싼 도구의 비용이 디자인 파일의 정리 상태를 따라 불어나지 않게 막습니다)**

`get_design_context`는 대응물이 없는 요소를 읽을 때만 부르고 그중 가장 작은 노드를 선택합니다.
비용이 노드 수에 비례합니다.
대응물이 있는 요소는 코드로 읽어도 쓸 곳이 없습니다.
대응물은 저장소나 프로젝트가 쓰는 UI 라이브러리에 이미 있는 컴포넌트입니다.
스크린샷과 메타데이터를 읽은 뒤 요소마다 대응물을 먼저 찾고 없는 요소만 남깁니다.

```mermaid
flowchart LR
	q1{"글자만 읽으려는<br>노드인가?"} -- 아니요 --> q2{"대응물이<br>있는가?"} -- 아니요 --> q3{"자손 노드가<br>40개를 넘는가?"} -- 아니요 --> r4("그 노드만<br>코드로 읽음")
	q1 -- 예 --> r1("스크린샷으로 안 읽힐 때만<br>그 노드를 코드로 읽음")
	q2 -- 예 --> r2("부르지 않고<br>스크린샷으로 확인")
	q3 -- 예 --> r3("필요한 자식 하나로<br>좁혀 다시 판정")
```

### 대상 판정

| 대상 | 판정 |
| --- | --- |
| 화면 전체, 구역 전체, 메모 래퍼 | 부르지 않습니다 |
| 글자만 읽을 텍스트 노드, 메모 프레임 | 스크린샷으로 읽히지 않을 때만 부릅니다 |
| 반복 목록 전체 | 부르지 않습니다. 항목에 대응물이 없을 때만 대표 항목 하나를 부릅니다 |
| 대응물이 있는 요소 | 부르지 않습니다. 모양은 스크린샷으로 확인합니다 |
| 메타데이터에서 자손 노드가 40개를 넘는 노드 | 부르지 않습니다. 필요한 자식 하나로 좁힙니다. 좁힐 자식이 없고 스크린샷으로 안 읽히면 한 번만 부르고 노드 id와 어림 토큰을 보고의 `get_design_context` 항목에 적습니다 |
| 대응물이 없고 자손 노드가 적은 노드 | 부릅니다 |

자손 노드는 메타데이터에서 그 노드 아래에 있는 모든 노드의 수입니다.
40개는 어림값입니다.
노드 하나가 약 230(Dev Mode 추정 약 63k ÷ 270)이라 40개면 한 번에 10k 안쪽입니다.
응답이 코드 대신 메타데이터로 오면 노드가 크다는 신호입니다.
`forceCode`로 억지로 받지 않고 대상을 좁힙니다.

### 호출 인자

| 인자 | 값 |
| --- | --- |
| `excludeScreenshot` | `true`입니다. 스크린샷은 `get_screenshot`으로 이미 받았습니다 |
| `forceCode` | 켜지 않습니다 |
| `skillNames` | `figma-design-to-code`입니다. MCP 리소스로 읽었으면 `resource:`를 붙입니다 |
| `clientFrameworks`, `clientLanguages` | 프로젝트의 프레임워크와 언어입니다 |

### 공식 스킬과의 관계

`get_design_context`는 부르기 전에 Figma 공식 `figma-design-to-code` 스킬을 읽으라고 요구합니다.
그 스킬을 읽되 아래 항목은 이 규칙이 우선합니다.
부딪히지 않는 지시는 그대로 따릅니다.

| 공식 스킬이나 도구 설명의 지시 | 이 규칙 |
| --- | --- |
| 첫 호출에서 스크린샷을 함께 받습니다 | 스크린샷은 이미 받았으므로 뺍니다 |
| 응답이 성기면 보이는 자식 노드를 한꺼번에 병렬로 다시 부릅니다 | 대응물이 없는 자식 하나만 부릅니다 |
| `get_design_context` 응답으로만 구현합니다 | 대응물이 있는 요소는 그 컴포넌트와 스크린샷으로 구현합니다 |
| 에셋은 다른 도구로 내려받지 않습니다 | 에셋만 필요한 노드는 `download_assets`로 받습니다 |
| `get_metadata`보다 `get_design_context`를 먼저 씁니다 | `read-start-with-screenshot-and-metadata` 순서를 따릅니다 |

참고: [Figma 문서: 큰 프레임은 피하기](https://developers.figma.com/docs/figma-mcp-server/avoid-large-frames/),
[Figma 문서: Code Connect 연동](https://developers.figma.com/docs/figma-mcp-server/code-connect-integration/).

**Incorrect 1 (성긴 응답을 받고 보이는 자식을 모두 다시 부릅니다):**

<<< ../examples/read-call-design-context-only-on-small-unmatched-nodes/01-incorrect.txt

**Correct 1 (부모를 부르지 않고 대응물이 없는 자식 하나만 부릅니다):**

<<< ../examples/read-call-design-context-only-on-small-unmatched-nodes/02-correct.txt

**Incorrect 2 (스크린샷을 다시 받고 큰 노드를 코드로 강제합니다):**

<<< ../examples/read-call-design-context-only-on-small-unmatched-nodes/03-incorrect.json

**Correct 2 (스크린샷을 빼고 작은 노드만 읽습니다):**

<<< ../examples/read-call-design-context-only-on-small-unmatched-nodes/04-correct.json
