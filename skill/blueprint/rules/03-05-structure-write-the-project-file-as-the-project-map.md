---
layer: full
readWhen: `project.md`를 쓸 때
---

# 프로젝트 설계서의 프로젝트 색인 구성

`project.md`는 `Overview`, `Questions`, `Domain`, `Shared`, `Structure`, `Reference`로 쓰고,
화면마다 되풀이될 내용은 여기에 한 번만 적습니다.
skill 규약은 베끼지 않고 이름과 프로젝트 예외만 적습니다.

`project.md`는 모든 화면 설계서의 바탕입니다.
화면 설계서에 되풀이될 내용을 여기에 한 번만 적고 화면 설계서는 `[project.md Roles](project.md#roles)`처럼 가리킵니다.

## 문서 머리

| 항목 | 내용 |
| --- | --- |
| 문서 제목 | `# <프로젝트 이름> 프로젝트 설계서` |
| `문서 정보` | 표 항목, 내용. 프로젝트, 상태, 작성일, 개정일, 근거 자료 |
| `목차` | 화면 설계서와 같은 링크 목록. 3.2 |

## 구성

| 대분류 | 중분류와 내용 | 둘 때 |
| --- | --- | --- |
| `Overview` | `화면` 표 화면, 파일, 경로, 상태. 파일은 `[coupon-list.md](coupon-list.md)`처럼 링크. 중분류 `Routes`에 라우트 트리와 공통 틀. 세션, 토큰, 스크롤 같은 앱 전체 약속 | 늘 |
| `Questions` | 프로젝트 전체에 걸친 질의와 질의 없이 정한 결정의 카드. 2.1 | 카드가 있을 때 |
| `Domain` | `Roles`, `Glossary`, `Lifecycle`, `Constraints`. `Roles`는 역할이 둘 이상일 때 | 해당 내용이 있을 때 |
| `Shared` | `Navigation`, `Errors`, `Format`, 필요하면 `Copy`, `Reuse`. 3.6 | 두 화면 이상이 같은 동작을 쓸 때 |
| `Structure` | `Data and API`에 spec 판, 생성 명령, 응답 캡처, 앱이 부르는 endpoint. `Tests`에 테스트 폴더와 층. `Conventions`에 적용 skill과 프로젝트 예외. 필요하면 `Layers`, `Known gaps` | 늘 |
| `Reference` | `Materials`에 근거 자료의 기준 범위 표와 자료가 어긋날 때의 기준. `Revisions` | 늘 |

아래 중분류는 각 규칙이 정합니다.

| 중분류 | 정하는 규칙 |
| --- | --- |
| `Roles` | 3.8 |
| `Glossary`, `Lifecycle` | 3.11 |
| `Constraints` | 3.12 |
| `Materials` | 1.1 |
| `Revisions` | 3.4 |

## 판단 기준

| 적으려는 내용 | 처리 |
| --- | --- |
| 화면 설계서에 적으려는 라우트, 역할, 용어, 제약 | `project.md`에 한 번 적고 화면 설계서는 `관련 정의` 목록에서 가리킴 |
| 두 화면 이상이 쓰는 동작 | `project.md`의 `Shared` |
| 한 화면만 쓰는 동작 | 그 화면 설계서 |
| skill이 정한 규약 | 베끼지 않고 `Conventions`에 skill 이름만 적음 |
| 프로젝트가 skill과 다르게 정한 예외 | `Conventions`의 `적용 skill 및 예외` 표의 `프로젝트 예외` 행 |
| 폴더 계층과 소유 규칙 가운데 프로젝트 예외 | `Structure`의 `Layers` |
| 알고도 둔 결함과 코드의 함정. 화면 설계서에서 가리키는 내용 | `Structure`의 `Known gaps` |

## 유의 사항

- 해당하는 내용이 없는 대분류와 중분류는 두지 않습니다.
- 화면 설계서를 새로 만들면 `Overview`의 `화면` 표에 행을 더합니다.
- 화면 설계서는 `관련 정의` 목록에 `- 권한: [project.md Roles](project.md#roles)` 꼴로 가리키는 줄을 모읍니다.

## 관련 규칙

- 4.6: 라우트 트리와 테스트 폴더 트리를 그리는 법
- 4.5: 다른 파일의 절을 가리키는 꼴

참고: [Google 문서 가이드: 중복은 악입니다](https://google.github.io/styleguide/docguide/best_practices.html),
[Write the Docs 원칙: 고유성](https://www.writethedocs.org/guide/writing/docs-principles/#unique).

**Incorrect 1 (skill 규약 본문을 프로젝트 설계서에 베끼면 규약이 두 곳에서 따로 바뀝니다):**

`project.md`

```markdown
### Conventions

**대기와 오류**

- 대기 경계는 구역마다 두고 스피너 대신 스켈레톤
- 오류 경계는 함께 실패하는 구역에만
- `resetKeys`는 조회 입력이 바뀔 때
- 다시 조회는 `useDeferredValue`로 지연
- 위젯 지역 상태를 화면도 읽으면 소유를 화면으로
```

**Correct 1 (목차가 여섯 대분류를 보여 주고 `Conventions`에는 skill 이름과 프로젝트 예외만 적습니다):**

`project.md`

```markdown
# 쿠폰 콘솔 프로젝트 설계서

**문서 정보**

| 항목 | 내용 |
| --- | --- |
| 프로젝트 | 쿠폰 콘솔 (coupon-console) |
| 상태 | Design |
| 작성일 | 2026-12-02 |
| 개정일 | 2026-12-08. 이력은 [Revisions](#revisions) |
| 근거 자료 | Figma 12-08, spec 12-01, 응답 캡처 12-03, 전달문 12-01 |

**목차**

- [Overview](#overview): 화면 목록
  - [Routes](#routes): 라우트 트리와 공통 틀
- [Questions](#questions): 프로젝트 전체에 걸친 질의와 결정
  - [list-state-in-url](#list-state-in-url): 개발 결정. 목록 조건을 주소에 두는 방식
- [Domain](#domain): 역할, 용어, 상태 전이, 제약
  - [Roles](#roles): 역할과 담당 업무
  - [Glossary](#glossary): 도메인 용어와 코드 이름
  - [Lifecycle](#lifecycle): 쿠폰 상태와 상태 전이
  - [Constraints](#constraints): 데이터 규모, 지원 환경, 성능 목표, 보안 조건
- [Shared](#shared): 두 화면 이상이 쓰는 동작
  - [Navigation](#navigation): 화면 사이 이동
  - [Errors](#errors): 공통 오류의 반응과 화면 문구
  - [Format](#format): 날짜와 숫자 표기
- [Structure](#structure): 코드 구성의 기준
  - [Data and API](#data-and-api): spec 판, 생성 명령, 응답 캡처, 호출 endpoint
  - [Tests](#tests): 테스트 폴더와 층
  - [Conventions](#conventions): 적용 skill과 프로젝트 예외
- [Reference](#reference): 근거 자료의 기준 범위와 개정 이력
  - [Materials](#materials): 자료별 기준 범위, 자료 간 불일치 시 기준
  - [Revisions](#revisions): 개정 일자, 근거, 변경 내용
```

`project.md`

```markdown
### Conventions

**적용 skill 및 예외**

| 항목 | 내용 |
| --- | --- |
| 적용 skill | `convention-blueprint`, `convention-react`, `convention-css` |
|  | `convention-typescript`, `convention-testing` |
| 프로젝트 예외 | 대기 자리 높이 = 구역 컨테이너의 `min-height`. 모든 화면 |
```
