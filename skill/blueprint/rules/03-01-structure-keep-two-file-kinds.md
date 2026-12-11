---
title: Keep Two File Kinds
titleKo: 설계서 파일 두 종류로 제한
impact: HIGH
impactDescription: 파일 종류가 늘어 같은 정보가 여러 파일에 흩어지거나 변경분 파일이 쌓이는 일을 막습니다
appliesWhen:
  - 설계서 파일을 새로 만들 때
  - 설계서 파일을 나누거나 합치려 할 때
  - 설계서 폴더의 위치나 커밋 여부를 정할 때
tags: structure, files, txt, private
---

## Keep Two File Kinds

**Impact: HIGH (파일 종류가 늘어 같은 정보가 여러 파일에 흩어지거나 변경분 파일이 쌓이는 일을 막습니다)**

설계서는 `docs/design/` 아래 두 종류의 `.txt` 파일만 둡니다.
프로젝트에 하나인 프로젝트 설계서 `project.txt`와 화면마다 하나인 화면 설계서 `<화면>.txt`입니다.
파일 종류가 늘면 같은 화면의 현행 내용이 여러 파일에 흩어지기 때문입니다.

### 구성

| 파일 | 역할 | 정하는 규칙 |
| --- | --- | --- |
| `project.txt` | 프로젝트 설계서. 화면 목록, 라우트, 프로젝트 질의, 역할, 용어, 상태 전이, 제약, 공통 동작, API 기준, 근거 자료의 기준 범위 | `structure-write-the-project-file-as-the-project-map` |
| `<화면>.txt` | 화면 설계서. 범위, 구현 단계, 그 화면의 질의, 화면, 구조, 시나리오, 근거 자료, 개정 이력. 예: `coupon-list.txt` | `structure-order-screen-docs-for-two-readers` |
| `img/<화면>/` | 영역 표시 그림 | `writing-show-regions-as-marked-figma-figures` |

### 형식

- 설계서는 렌더링하지 않고 한글이 두 칸인 고정폭 글꼴에서 글 그대로 읽습니다.
- Markdown 문법은 쓰지 않고 코드 이름과 값을 감싸는 백틱만 씁니다.
- 상자, 이름 줄, 빈 줄은 `writing-lay-out-raw-text-with-boxes-and-name-lines`가 정합니다.
- 표는 `writing-draw-tables-as-ascii-grids`가 정합니다.
- 다른 형식에서 만들어 내는 변환 단계는 없습니다.
- 에이전트가 `.txt`를 직접 쓰고 직접 고칩니다.

### 공개 범위

설계서는 작성자 혼자 읽는 비공개 자료라 공유 저장소에 커밋하지 않습니다.
폴더를 저장소 밖에 두거나 `.git/info/exclude`에 `docs/design/`을 적습니다.
기획자나 BE에게 물을 내용은 사용자가 다른 경로로 묻고 답을 가져옵니다.

### 옛 문서의 대체

| 옛 문서 | 지금 위치 |
| --- | --- |
| `overview.md` | `project.txt` |
| `shared.md` | `project.txt`의 `SHARED` |
| `questions.md` | 없음. 질의 카드의 원본은 화면 설계서의 `QUESTIONS`, 프로젝트 질의는 `project.txt`의 `QUESTIONS` |
| `screen/<화면>.md` | `<화면>.txt` |
| `change/<YYMMDD>-<주제>.md` | 고친 파일의 `Revisions` 표 |

### 시작 순서

| 순서 | 작업 | 정하는 규칙 |
| --- | --- | --- |
| 1 | `docs/design/`과 `img/`를 만들고 공유 저장소에서 제외 | 위 공개 범위 |
| 2 | `project.txt`의 문서 머리, `OVERVIEW`, `Materials` | `structure-write-the-project-file-as-the-project-map`, `material-build-the-truth-table-first` |
| 3 | 첫 화면 설계서 | `structure-order-screen-docs-for-two-readers` |
| 4 | 두 번째 화면이 같은 동작을 쓰면 `project.txt`의 `SHARED` | `structure-define-shared-behavior-once` |

### 유의 사항

- 증분 기능도 그 화면 설계서 안에서 현행 내용으로 고쳐 씁니다.
- 남은 작업 파일, 변경분 파일, 질의 목록 파일, 색인 `README.md`는 만들지 않습니다.
- 그 정보는 화면 설계서의 `PLAN`, `QUESTIONS`, `Revisions`와 `project.txt`의 `OVERVIEW`에 둡니다.
- 보드를 함께 쓰는 프로젝트도 설계 내용의 원본은 파일입니다. `stage-mirror-the-plan-to-the-board-when-used`가 정합니다.

참고: [Design Docs at Google: 구현 중 갱신](https://www.industrialempathy.com/posts/design-docs-at-google/),
[Google 문서 가이드: 최소한의 문서](https://google.github.io/styleguide/docguide/best_practices.html).

**Incorrect 1 (질의 목록, 변경분, 남은 작업을 따로 두면 같은 화면의 현행 내용이 여러 파일에 흩어집니다):**

<<< ../examples/structure-keep-two-file-kinds/01-incorrect.txt [docs/design/]

**Correct 1 (두 종류의 파일과 그림 폴더만 두고 폴더를 공유 저장소에서 제외합니다):**

<<< ../examples/structure-keep-two-file-kinds/02-correct-1.txt [docs/design/]

<<< ../examples/structure-keep-two-file-kinds/02-correct-2.txt [.git/info/exclude]
