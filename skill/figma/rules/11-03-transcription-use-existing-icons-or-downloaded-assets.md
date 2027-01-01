---
layer: full
readWhen: 에셋을 받을 때
---

# 기존 글리프나 내려받은 에셋을 쓰는 아이콘과 이미지

아이콘은 프로젝트 세트의 같은 모양을 쓰고 없으면 `download_assets`로 `asset/icon/`에 받으며,
데이터 그림은 응답 URL을 씁니다.
MCP 에셋 URL이나 손으로 그린 `path`를 남기지 않습니다.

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

```tsx
export const PinIcon = () => <img src="https://www.figma.com/api/mcp/asset/30e68a16/b2ddc.svg" alt="" />;
```

**Correct 1 (내려받아 저장한 에셋을 가져옵니다):**

```tsx
import pinIconUrl from "@/asset/icon/pin.svg";

export const PinIcon = () => <img src={pinIconUrl} alt="" />;
```

**Incorrect 2 (스크린샷의 모양을 보고 `path`를 손으로 그립니다):**

```tsx
<svg viewBox="0 0 16 16">
	<path d="M3 4h10l-4 5v4l-2-1V9z" />
</svg>
```

**Correct 2 (모양이 같은 기존 글리프를 씁니다):**

```tsx
<FilterIcon />
```
