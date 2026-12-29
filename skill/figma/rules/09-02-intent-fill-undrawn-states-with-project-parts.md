---
title: Fill Undrawn States with Existing Project Parts
titleKo: 그려지지 않은 상태의 프로젝트 기본 컴포넌트 적용과 보고
impact: HIGH
impactDescription: 디자인에 없는 로딩, 빈 목록, 오류 상태가 흰 화면이나 화면마다 다른 모양으로 남지 않습니다
appliesWhen:
  - 서버 데이터 목록, 입력, 비동기 동작이 있는 Figma 화면을 구현하거나 설계 문서로 옮길 때
  - 제외: 서버 데이터, 입력, 비동기 동작이 없는 정적 화면인 경우
tags: intent, states, loading, empty
---

## Fill Undrawn States with Existing Project Parts

**Impact: HIGH (디자인에 없는 로딩, 빈 목록, 오류 상태가 흰 화면이나 화면마다 다른 모양으로 남지 않습니다)**

Figma 화면에는 대개 데이터가 가득 찬 한 순간만 그려져 있습니다.
그려지지 않은 상태는 프로젝트에 이미 있는 컴포넌트로 채우고 채웠다는 사실을 보고에 적습니다.

| 상태 | 채우는 내용 |
| --- | --- |
| 로딩 | 프로젝트의 공용 로딩 컴포넌트. 스켈레톤을 쓰는 기준과 경계의 위치는 `react/runtime-place-suspense-boundaries-at-the-section-owner`가 정합니다 |
| 빈 목록 | 프로젝트의 빈 상태 표시와 고정 문구 |
| 오류 | 프로젝트의 오류 경계와 오류 표시 컴포넌트 |
| 비활성, 진행 중 | 컴포넌트에 있는 `disabled`, 진행 표시 |
| 긴 문구, 큰 숫자 | 칸 폭 처리는 `intent-treat-frame-sizes-and-sample-text-as-samples`가 정합니다 |

- 숨긴 레이어에 그 상태가 있으면 `read-collect-hidden-layers-and-annotations`에 따라 그 모양을 먼저 씁니다.
- 프로젝트에 그 컴포넌트가 없으면 `transcription-reuse-project-components-before-new-markup`의 차례를 따릅니다.
- 빈 상태 문구처럼 디자인에 없는 글자가 필요하면 가정한 문구로 구현하고 질문 목록에 올립니다.
- 설계 문서의 근거 자료로 읽을 때는 질문을 보고에 모으지 않고 설계 문서의 질의 목록으로 넘깁니다.

**Incorrect 1 (디자인에 없는 로딩 모양을 화면에서 새로 만듭니다):**

<<< ../examples/intent-fill-undrawn-states-with-project-parts/01-incorrect.tsx

**Correct 1 (프로젝트의 로딩 컴포넌트를 경계의 대체 화면으로 씁니다):**

<<< ../examples/intent-fill-undrawn-states-with-project-parts/02-correct.tsx

**Correct (채운 상태를 보고에 적습니다):**

<<< ../examples/intent-fill-undrawn-states-with-project-parts/03-correct.txt
