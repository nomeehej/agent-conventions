---
layer: full
readWhen: 파일을 만들거나 옛 문서를 옮길 때
---

# 설계서 파일 두 종류로 제한

설계서는 `docs/design/`의 `project.md`와 화면마다 `<화면>.md` 두 종류뿐이고 질의 목록, 변경분,
색인 파일을 만들지 않습니다.
비공개 자료라 커밋하지 않습니다.

설계서는 `docs/design/` 아래 두 종류의 `.md` 파일만 둡니다.
프로젝트에 하나인 프로젝트 설계서 `project.md`와 화면마다 하나인 화면 설계서 `<화면>.md`입니다.
파일 종류가 늘면 같은 화면의 현행 내용이 여러 파일에 흩어지기 때문입니다.

## 구성

| 파일 | 역할 | 정하는 규칙 |
| --- | --- | --- |
| `project.md` | 프로젝트 설계서. 화면 목록, 라우트, 프로젝트 질의, 역할, 용어, 상태 전이, 제약, 공통 동작, API 기준, 근거 자료의 기준 범위 | 3.5 |
| `<화면>.md` | 화면 설계서. 범위, 구현 단계, 그 화면의 질의, 화면, 구조, 시나리오, 근거 자료, 개정 이력. 예: `coupon-list.md` | 3.2 |
| `img/<화면>/` | 영역 표시 그림 | 4.7 |

## 형식

- 설계서는 GitHub Flavored Markdown으로 씁니다. 제목, 표, 목록, 링크, 그림, 코드 블록이 그려져 보입니다.
- HTML 태그는 쓰지 않습니다. 태그를 그리지 않는 곳에서는 `<br>` 같은 글자가 그대로 보이기 때문입니다.
- 제목, 이름 줄, 빈 줄은 4.1이 정합니다.
- 표는 4.2가 정합니다.
- 다른 형식에서 만들어 내는 변환 단계는 없습니다.
- 에이전트가 `.md`를 직접 쓰고 직접 고칩니다.

## 공개 범위

설계서는 작성자 혼자 읽는 비공개 자료라 공유 저장소에 커밋하지 않습니다.
폴더를 저장소 밖에 두거나 `.git/info/exclude`에 `docs/design/`을 적습니다.
기획자나 BE에게 물을 내용은 사용자가 다른 경로로 묻고 답을 가져옵니다.

## 옛 문서의 대체

| 옛 문서 | 지금 위치 |
| --- | --- |
| `overview.md` | `project.md` |
| `shared.md` | `project.md`의 `Shared` |
| `questions.md` | 없음. 질의 카드의 원본은 화면 설계서의 `Questions`, 프로젝트 질의는 `project.md`의 `Questions` |
| `screen/<화면>.md` | `<화면>.md` |
| `change/<YYMMDD>-<주제>.md` | 고친 파일의 `Revisions` 표 |
| 상자와 격자 표로 쓴 `<이름>.txt` | 이름이 같은 `<이름>.md`. 사실은 6.2으로 대조 |

## 시작 순서

| 순서 | 작업 | 정하는 규칙 |
| --- | --- | --- |
| 1 | `docs/design/`과 `img/`를 만들고 공유 저장소에서 제외 | 위 공개 범위 |
| 2 | `project.md`의 문서 머리, `Overview`, `Materials` | 3.5, 1.1 |
| 3 | 첫 화면 설계서 | 3.2 |
| 4 | 두 번째 화면이 같은 동작을 쓰면 `project.md`의 `Shared` | 3.6 |

## 유의 사항

- 증분 기능도 그 화면 설계서 안에서 현행 내용으로 고쳐 씁니다.
- 남은 작업 파일, 변경분 파일, 질의 목록 파일, 색인 `README.md`는 만들지 않습니다.
- 그 정보는 화면 설계서의 `Plan`, `Questions`, `Revisions`와 `project.md`의 `Overview`에 둡니다.
- 보드를 함께 쓰는 프로젝트도 설계 내용의 원본은 파일입니다. 5.4가 정합니다.

참고: [Design Docs at Google: 구현 중 갱신](https://www.industrialempathy.com/posts/design-docs-at-google/),
[Google 문서 가이드: 최소한의 문서](https://google.github.io/styleguide/docguide/best_practices.html).

**Incorrect 1 (질의 목록, 변경분, 남은 작업을 따로 두면 같은 화면의 현행 내용이 여러 파일에 흩어집니다):**

`docs/design/`

```text
docs/design/
├── README.md                       # 색인
├── project.md
├── coupon-list.md
├── coupon-list-questions.md        # 질의 목록
├── coupon-list-figma-1208.md       # Figma 12-08 변경분
└── open-items.md                   # 남은 작업
```

**Correct 1 (두 종류의 파일과 그림 폴더만 두고 폴더를 공유 저장소에서 제외합니다):**

`docs/design/`

```text
docs/design/
├── project.md
├── coupon-list.md
├── coupon-form.md
└── img/
    ├── coupon-list/
    └── coupon-form/
```

`.git/info/exclude`

```text
docs/design/
```
