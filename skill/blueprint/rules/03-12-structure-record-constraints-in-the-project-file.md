---
title: Record Constraints in the Project File
titleKo: 프로젝트 설계서의 비기능 제약 기록
impact: MEDIUM
impactDescription: 구현하는 사람마다 데이터 규모와 지원 환경을 다르게 가정하는 일을 막습니다
appliesWhen:
  - 프로젝트 설계서에 데이터 규모, 지원 브라우저와 폭, 성능 목표, 보안 조건을 적을 때
  - 제외: 한 화면에만 해당하는 규모나 성능을 적는 경우
tags: structure, constraints, domain
---

## Record Constraints in the Project File

**Impact: MEDIUM (구현하는 사람마다 데이터 규모와 지원 환경을 다르게 가정하는 일을 막습니다)**

설계가 전제하는 비기능 제약은 `project.md` `Domain`의 `Constraints`에 한 번만 적습니다.
화면 설계서는 `[project.md Constraints](project.md#constraints)`를 가리키기만 하고 수치를 다시 적지 않습니다.
제약을 적지 않으면 구현하는 사람마다 다른 데이터 규모와 지원 환경을 가정하기 때문입니다.

### 구성

`제약` 표의 칸입니다.

| 칸 | 쓰는 법 |
| --- | --- |
| 항목 | 제약의 종류. 데이터 규모, 브라우저, 폭, 성능, 보안 |
| 제약 | 수치와 대상. 브라우저는 이름과 버전 |
| 적용 범위 | 제약이 걸리는 화면의 이름. 모든 화면에 걸리면 `모든 화면` |
| 출처 | 근거 자료와 판. 예: `전달문 12-01 환경` |

### 판단 기준

| 제약 | 처리 |
| --- | --- |
| 두 화면 이상이 전제하는 데이터 규모, 지원 환경, 성능 목표 | `Constraints`의 행 |
| 한 화면에만 해당하는 규모나 성능 | 그 화면 설계서의 구역 중분류 |
| 역할에 따라 달라지는 화면 표시. 열람자에게 작업 열을 숨김 | `Constraints`에 적지 않고 화면 설계서의 `Permissions` |
| 역할과 무관한 보안 조건. 고객 연락처를 모든 화면에서 제외 | `Constraints`의 보안 행 |
| 세션, 토큰처럼 앱 전체 약속 | `project.md`의 `Routes`. 보안 행에 되풀이하지 않음 |

### 유의 사항

- 제약 칸에는 수치와 대상을 적습니다.
- `빠르게`, `최신`처럼 잴 수 없는 말은 쓰지 않습니다.
- 보안 행에는 화면에 드러나는 조건만 적습니다.
- 서버 전체의 보안 설계는 설계서의 범위 밖입니다.
- 근거 자료에 없는 수치는 지어내지 않습니다.
- 그런 수치는 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-tabulate-permissions-by-role`: 역할에 따라 달라지는 화면 표시
- `structure-record-responsive-behavior-by-width`: 지원 폭 안에서 구역이 바뀌는 조건과 모양
- `structure-write-the-project-file-as-the-project-map`: `Constraints`가 들어가는 프로젝트 설계서

참고: [Design Docs at Google: 교차 관심사](https://www.industrialempathy.com/posts/design-docs-at-google/).

**Incorrect 1 (구역 중분류에 `빠르게`, `최신 브라우저`처럼 잴 수 없는 말을 적어 규모와 지원 환경을 구현하는 쪽이 가정합니다):**

<<< ../examples/structure-record-constraints-in-the-project-file/01-incorrect.markdown [coupon-list.md]

**Correct 1 (프로젝트 설계서에 수치와 출처로 제약을 적고 적용 범위에 화면 이름을 적습니다):**

<<< ../examples/structure-record-constraints-in-the-project-file/02-correct.markdown [project.md]
