---
title: Use Existing Icons or Downloaded Assets
titleKo: 기존 글리프나 내려받은 에셋을 쓰는 아이콘과 이미지
impact: MEDIUM
impactDescription: 만료되는 에셋 URL과 손으로 그린 도형이 코드에 남지 않습니다
appliesWhen:
  - Figma의 아이콘, 로고, 이미지를 코드에 넣을 때
  - 코드에 `figma.com/api/mcp/asset` URL이나 손으로 쓴 SVG `path`가 들어갈 때
tags: transcription, icons, assets
---

## Use Existing Icons or Downloaded Assets

**Impact: MEDIUM (만료되는 에셋 URL과 손으로 그린 도형이 코드에 남지 않습니다)**

아이콘은 프로젝트 아이콘 세트에서 먼저 찾고 없으면 Figma 에셋을 내려받아 저장소의 `asset/icon/`에 저장합니다.
스크린샷 URL은 수명이 짧고 `get_design_context` 에셋 URL도 시간이 지나면 만료됩니다.
두 URL을 코드에 남기면 배포한 화면에서 그림이 사라집니다.

```mermaid
flowchart LR
	q1{"데이터가 주는<br>그림인가?"} -- 아니요 --> q2{"모양이 같은<br>글리프가 있는가?"} -- 아니요 --> r3("download_assets로<br>받아 저장")
	q1 -- 예 --> r1("서버 응답의<br>이미지 URL을 씀")
	q2 -- 예 --> r2("그 글리프를 씀")
```

| 상황 | 처리 |
| --- | --- |
| 프로젝트 아이콘 세트에 모양이 같은 글리프가 있음 | 그 글리프를 씁니다. 이름만 같고 모양이 다르면 같은 글리프가 아닙니다 |
| 같은 글리프가 없음 | 그 노드에 `download_assets`를 불러 `svgAssets` 항목을 받아 저장소의 `asset/icon/`에 저장합니다. `defaultFormat`은 넘기지 않습니다 |
| 사진, 상품 이미지처럼 데이터가 주는 그림 | 에셋으로 두지 않고 서버 응답의 이미지 URL을 씁니다 |

- 아이콘 하나가 필요할 때 `get_design_context` 대신 `download_assets`를 부르면 코드 없이 에셋만 옵니다.
- `download_assets`는 원격 서버 전용입니다. 데스크톱 서버면 `get_design_context`가 내려받은 에셋을 씁니다.
- 모양을 보고 SVG `path`를 손으로 그리지 않습니다.
- 내려받은 SVG의 `width`, `height`는 지우지 않습니다.

참고: [Figma: download_assets](https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts/#download_assets).

**Incorrect 1 (MCP 에셋 URL을 그대로 코드에 둡니다):**

<<< ../examples/transcription-use-existing-icons-or-downloaded-assets/01-incorrect.tsx

**Correct 1 (내려받아 저장한 에셋을 가져옵니다):**

<<< ../examples/transcription-use-existing-icons-or-downloaded-assets/02-correct.tsx

**Incorrect 2 (스크린샷의 모양을 보고 `path`를 손으로 그립니다):**

<<< ../examples/transcription-use-existing-icons-or-downloaded-assets/03-incorrect.tsx

**Correct 2 (모양이 같은 기존 글리프를 씁니다):**

<<< ../examples/transcription-use-existing-icons-or-downloaded-assets/04-correct.tsx
