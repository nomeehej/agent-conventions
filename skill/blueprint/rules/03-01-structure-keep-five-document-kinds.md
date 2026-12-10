---
title: Keep Five Document Kinds
titleKo: 문서 종류 다섯 가지로 제한
impact: HIGH
impactDescription: 문서 종류가 늘어 같은 정보가 여러 문서에 흩어지거나 증분 문서가 쌓이는 일을 막습니다
appliesWhen:
  - 설계 문서를 새로 만들 때
  - 설계 문서를 나누거나 합치려 할 때
tags: structure, documents
---

## Keep Five Document Kinds

**Impact: HIGH (문서 종류가 늘어 같은 정보가 여러 문서에 흩어지거나 증분 문서가 쌓이는 일을 막습니다)**

설계 문서는 `docs/design/` 아래 다섯 종류만 둡니다.
화면 하나는 문서 하나입니다.

### 구성

| 문서 | 역할 |
| --- | --- |
| `overview.md` | 프로젝트 색인. 라우트, 역할, 용어집, 상태 전이, 제약, 계층, API 기준, 근거 자료의 기준 자료표, 규약 링크 |
| `shared.md` | 두 화면 이상이 같이 쓰는 동작. 규칙, 글, 부품 |
| `questions.md` | 화면별 질의 목록과 화면에 묶이지 않는 질의 |
| `screen/<화면>.md` | 화면 설계서. 계획, 그 화면의 질의, 늘 현행 내용 |
| `change/<YYMMDD>-<주제>.md` | 변경 요청서. 전달, Figma 수정, spec 갱신 한 건 |

### 머리 정보

- frontmatter 키는 `name`, `label`, `created`입니다.
- `revised`는 화면 설계서만 더합니다.
- 문서 제목은 `name`입니다. 본문에 제목 줄을 두지 않습니다.
- `label`은 무슨 문서인지 한 줄입니다. 주제 뒤에 마침표를 찍고 핵심 항목을 쉼표로 잇습니다.

### 시작 순서

새 프로젝트는 아래 순서로 시작합니다.

| 순서 | 일 | 정하는 규칙 |
| --- | --- | --- |
| 1 | `docs/design/`, 색인 `README.md`, `img/figma.svg`, `img/star.svg`를 만듦 | — |
| 2 | 검사 스크립트를 `script/blueprint/check-docs.mjs`로 복사 | `verify-run-the-checks-before-handing-over` |
| 3 | `overview.md`, `questions.md` 틀 | `structure-write-overview-as-the-project-map`, `question-keep-cards-in-the-screen-doc` |
| 4 | 첫 화면 설계서 | `structure-order-screen-docs-for-two-readers` |
| 5 | 두 번째 화면이 같은 동작을 쓰면 `shared.md` | `structure-define-shared-behavior-once` |

### 유의 사항

- 증분 기능도 그 화면 설계서 안에서 현행 내용으로 고쳐 씁니다.
- 남은 일감 문서, 증분 문서, 화면별 질의 문서는 만들지 않습니다.
  그 정보는 화면 설계서의 `Plan`, `Questions` 절과 변경 요청서에 둡니다.
- `README.md`는 문서마다 링크 한 줄인 색인만 둡니다.
- `README.md`는 지금 단계를 개요 문서 링크로 가리킵니다.
- 문서를 더하면 `README.md` 색인에도 더합니다.
- 그림은 `img/<화면>/`에 둡니다.
- 아이콘 `img/figma.svg`와 추천 별 `img/star.svg`는 `img/` 바로 아래에 둡니다.

참고: [Design Docs at Google: 구현 중 갱신](https://www.industrialempathy.com/posts/design-docs-at-google/),
[Google 문서 가이드: 최소한의 문서](https://google.github.io/styleguide/docguide/best_practices.html).

**Incorrect 1 (증분 문서와 남은 일감 문서를 따로 만들면 같은 화면의 현행 내용이 세 곳에 흩어집니다):**

<<< ../examples/structure-keep-five-document-kinds/01-incorrect.markdown

**Correct 1 (다섯 종류와 그림 폴더만 두고 증분은 화면 설계서 안에서 고쳐 씁니다):**

<<< ../examples/structure-keep-five-document-kinds/02-correct.markdown
