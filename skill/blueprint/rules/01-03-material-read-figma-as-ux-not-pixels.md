---
title: Read Figma as UX Not Pixels
titleKo: Figma 시안의 UX 중심 해석
impact: CRITICAL
impactDescription: UX 안의 임의 치수를 설계서에 옮겨 적어 구현이 프로젝트 기본값과 어긋나는 일을 막습니다
appliesWhen:
  - Figma 파일이나 노드를 설계서의 근거 자료로 읽을 때
  - Figma의 폭, 간격, 줄 높이를 설계서에 적으려 할 때
  - 제외: 설계서 없이 Figma를 보고 코드를 구현하는 경우
requiresSelected: figma/read-start-with-screenshot-and-metadata, figma/read-choose-the-node-each-tool-reads
tags: material, figma, ux, capture
---

## Read Figma as UX Not Pixels

**Impact: CRITICAL (UX 안의 임의 치수를 설계서에 옮겨 적어 구현이 프로젝트 기본값과 어긋나는 일을 막습니다)**

기획이 그린 Figma는 UX 안입니다.
안쪽 치수는 읽지 않고 프로젝트 기본값에 맡깁니다.

### 읽기 대상

| 읽는 항목 | 안 읽는 항목 |
| --- | --- |
| 열 폭의 급 (100px 단위), 정렬 방향 | 안쪽 패딩, 간격, 줄 높이 |
| 문구, 열 순서, 조작 아이콘 | 글꼴 크기, 모서리 반경 |
| 색, 표기 | 그림자 |
| 메모, 변경 이력, 댓글의 요지 | 레이어 이름 |

### 판단 기준

| 항목 | 처리 |
| --- | --- |
| 픽셀 차이 | 어긋남으로 보고하지 않음 |
| 폭 급, 정렬, 문구, 순서, 색, 표기가 다름 | 어긋남으로 보고. 어긋남은 이 경우뿐 |
| 100px 폭 급 | 처음 그릴 때의 기준. 구현에서는 최소 폭의 후보로 읽음 |
| 기획이 수정 요청 메모에 적은 치수 | 메모의 값 그대로 반영. 폭 급과 상관없음 |

### 유의 사항

- 설계서에 남기는 내용은 표 `Figma` 칸의 노드 id, 구역 그림의 캡처, 메모와 댓글의 요지입니다.
- 수천 노드짜리 래퍼는 메타데이터를 파일로 받아 스크립트로만 파싱합니다.
  그 래퍼는 화면 프레임 아래 구역 프레임만 캡처합니다.
- 댓글은 REST `GET /v1/files/{key}/comments`로 받습니다. MCP에 없기 때문입니다.
- 토큰은 git 밖에 둡니다.
- 구현 단계의 실측 대조는 설계서에 적은 항목에만 겁니다.

### 관련 규칙

- `figma/read-start-with-screenshot-and-metadata`: 호출 순서
- `figma/read-choose-the-node-each-tool-reads`: 대상 노드
- `figma/verify-measure-rendered-values-before-claiming-parity`: 구현 단계의 실측 대조

**Incorrect 1 (Figma 프레임의 치수를 그대로 설계서의 계약으로 적습니다):**

<<< ../examples/material-read-figma-as-ux-not-pixels/01-incorrect.markdown [coupon-list.md]

**Correct 1 (폭 급과 정렬, 문구만 적고 안쪽 치수는 프로젝트 부품 기본값으로 둡니다):**

<<< ../examples/material-read-figma-as-ux-not-pixels/02-correct.markdown [coupon-list.md]
