---
title: Read Figma as UX Not Pixels
titleKo: Figma 시안의 UX 중심 해석
impact: CRITICAL
impactDescription: UX 안의 임의 치수를 문서에 옮겨 적어 구현이 프로젝트 기본값과 어긋나는 일을 막습니다
appliesWhen:
  - Figma 파일이나 노드를 설계 문서의 근거 자료로 읽을 때
  - Figma의 폭, 간격, 줄 높이를 문서에 적으려 할 때
  - 제외: 설계 문서 없이 Figma를 보고 코드를 구현하는 경우
requiresSelected: figma/read-start-with-screenshot-and-metadata, figma/read-choose-the-node-each-tool-reads
tags: material, figma, ux, capture
---

## Read Figma as UX Not Pixels

**Impact: CRITICAL (UX 안의 임의 치수를 문서에 옮겨 적어 구현이 프로젝트 기본값과 어긋나는 일을 막습니다)**

기획이 그린 Figma는 UX 안입니다.
폭 급, 정렬, 문구, 순서, 아이콘, 색, 표기를 읽고 안쪽 치수는 프로젝트 기본값에 맡깁니다.

| 읽는 것 | 안 읽는 것 |
| --- | --- |
| 열 폭의 급 (100px 단위), 정렬 방향 | 안쪽 패딩, 간격, 줄 높이 |
| 문구, 열 순서, 조작 아이콘 | 글꼴 크기, 모서리 반경 |
| 색, 표기 | 그림자 |
| 메모, 변경 이력, 댓글의 요지 | 레이어 이름 |

호출 순서는 `figma/read-start-with-screenshot-and-metadata`가 정합니다.
대상 노드는 `figma/read-choose-the-node-each-tool-reads`가 정합니다.
문서에 남기는 것은 읽은 구역 프레임 목록, 구역 캡처, 메모와 댓글의 요지입니다.
수천 노드짜리 래퍼는 메타데이터를 파일로 받아 스크립트로만 파싱하고 화면 프레임 아래 구역 프레임만 캡처합니다.
댓글은 REST `GET /v1/files/{key}/comments`로 받습니다. MCP에 없기 때문입니다.
토큰은 git 밖에 둡니다.

픽셀 차이는 어긋남으로 보고하지 않습니다. 폭 급, 정렬, 문구, 순서, 색, 표기가 다를 때만 어긋남입니다.
100px 급은 처음 그릴 때의 기준입니다. 기획이 수정 요청 메모에 적은 치수는 급과 상관없이 메모의 값 그대로 반영합니다.
구현에서는 폭 급을 최소 폭의 후보로 읽습니다.
구현 단계의 실측 대조(`figma/verify-measure-rendered-values-before-claiming-parity`)는 설계 문서에 적은 항목에만 겁니다.

**Incorrect 1 (Figma 프레임의 치수를 그대로 문서의 계약으로 적습니다):**

<<< ../examples/material-read-figma-as-ux-not-pixels/01-incorrect.markdown

**Correct 1 (폭 급과 정렬, 문구만 적고 치수는 프로젝트 부품 기본값으로 둡니다):**

<<< ../examples/material-read-figma-as-ux-not-pixels/02-correct.markdown
