---
title: Order Screen Docs for Two Readers
titleKo: 독자 기준 화면 설계서 장 순서
impact: HIGH
impactDescription: 사람은 요약부와 구역 절만 읽고 결론을 알게 하고 구현하는 쪽은 Structure와 Check까지 읽어 코드 없이 구현하게 합니다
appliesWhen:
  - 화면 설계서를 쓰거나 절을 옮길 때
  - 화면 설계서에 새 절을 더할 때
tags: structure, screen, overview, part
---

## Order Screen Docs for Two Readers

**Impact: HIGH (사람은 요약부와 구역 절만 읽고 결론을 알게 하고 구현하는 쪽은 Structure와 Check까지 읽어 코드 없이 구현하게 합니다)**

화면 설계서는 요약부와 네 장으로 씁니다.
위쪽은 무엇을 어떤 순서로 만드는지 보여 주고, 아래로 갈수록 구현과 확인에만 필요한 내용이 나옵니다.

### 구성

| 장 | 절 | 내용 |
| --- | --- | --- |
| 요약부 | 첫 줄 | 상태와 근거 자료 판. 이어서 화면 요약 두 줄 |
| 요약부 | `Overview` | 구역 색인 표 `#`, `Region`, `Content`. 대기 링크, 완료 기준은 `Scope` 링크, 공통 명세 안내 한 줄 |
| 요약부 | `Scope` | 필수. `In`, `Out`, `Done when` 줄. `structure-state-scope-non-goals-and-done-criteria` |
| 요약부 | `Plan` | 단계 표. `stage-split-work-into-gated-stages` |
| 요약부 | `Questions` | 그 화면의 질의. `question-keep-cards-in-the-screen-doc` |
| `Screen` | 구역마다 절 | 아래 구역 절 순서 |
| `Screen` | `Responsive` | 폭에 따라 구역이 바뀔 때만. `Width`, `Region`, `Change`. `structure-record-responsive-behavior-by-width` |
| `Screen` | `Loading, empty and errors` | 구역마다 대기, 빈 값, 실패, `Check`. 실패의 코드별 반응은 `Errors`나 `shared.md`로 링크 |
| `Screen` | `Permissions` | 역할 둘 이상이 화면을 다르게 볼 때만. `Role`, `Sees`, `Can do`와 `Region`, `Who`, `Without permission`. `structure-tabulate-permissions-by-role` |
| `Screen` | `Validation` | 화면에 입력이 있을 때만. `Field`, `Rule`, `When`, `Message`, `Check`. `structure-define-validation-per-field` |
| `Screen` | `Copy` | 화면 글 원문. `Region`, `Where`, `Text`. 오류 글은 `Errors`, 검증 글은 `Validation`, 권한 없음 글은 `Permissions`의 표에 적음 |
| `Structure` | `Reuse` | `Need`, `Use`, `Where`. 이미 있는 부품과 쓰는 위치 |
| `Structure` | `Data and API` | `Endpoint`, `Caller`, `Query ← Source`. 아래 `### Mock` |
| `Structure` | `Errors` | 이 화면이 `shared.md`와 다르게 반응하는 코드가 있을 때만. `Endpoint`, `Status or code`, `Reaction`, `Copy`, `Check`. `structure-map-error-codes-to-reactions-and-copy` |
| `Structure` | `State` | `Key`, `Default`, `Changed by` |
| `Structure` | `Rules` | `Rule`, `Detail`, `Code`. 여러 구역이 쓰는 계산 |
| `Structure` | `Chart mappers` | 차트가 있는 화면만. `Input`, `Output`, `Golden` |
| `Structure` | `Tree` | 화면 폴더 트리. 파일은 여기에만 적음 |
| `Check` | `Scenarios` | 테스트 파일별 시나리오 표. `stage-derive-checks-from-state-tables` |
| `Reference` | `Sources` | 읽은 근거 자료, 그림을 다시 뜨는 명령. `<details open>` |

### 판단 기준

| 절의 내용 | 장 |
| --- | --- |
| 사람이 화면에서 보고 승인하는 결과. 구역, 폭별 모양, 역할별 화면, 입력 검증, 화면 글 | `Screen` |
| 코드, endpoint, 응답에서 옮긴 대응표. 부품, 조회, 서버 응답 반응, 상태 키, 계산 | `Structure` |

### 제목 단계

- 요약부는 장 제목 없이 둡니다.
- 나머지는 `# Screen`, `# Structure`, `# Check`, `# Reference` 제목으로 엽니다.
- 절 제목은 `##`입니다.
- 절 안의 소제목은 `###`입니다.
- 다른 문서 종류는 장 없이 `##` 절만 둡니다.

### 구역 절 순서

없는 항목은 건너뛰고 순서는 바꾸지 않습니다.

| 순서 | 항목 |
| --- | --- |
| 1 | 결론 한 줄 |
| 2 | 영역 표시 그림. `writing-show-regions-as-marked-figma-figures` |
| 3 | 부분 표 `#`, `Part`, `Rule`, `Figma`. `#`은 그림의 표시 번호 |
| 4 | API 표 `API`, `Hook`, `For` |
| 5 | 코드 트리. `Tree`에 없는 구역 안쪽 구조만. `writing-draw-flows-with-mermaid-and-trees-as-text` |
| 6 | 그 구역만의 규칙 표, Mermaid, 목록 |

### 유의 사항

- 절 제목 바로 아래 한 줄이 그 절의 결론입니다.
- 그 줄만 읽고 넘어가도 되게 씁니다.
- `Scope` 절에는 결론 줄을 따로 두지 않습니다.
- 세 줄이 곧 결론이기 때문입니다.
- 요약부의 첫 절은 `Overview`입니다. `Screen` 장과 이름을 겹치지 않습니다.
- 대기, 빈 값, 실패를 다루는 절도 `State`와 겹치지 않게 `Loading, empty and errors`입니다.
- 절을 더할 때는 위 판단 기준으로 어느 장에 속하는지 먼저 정합니다.
- 구성 표에 조건이 붙은 절은 그 조건이 맞을 때만 새로 씁니다.
- 해당하지 않는 절을 빈 표로 두지 않습니다.
- `Scope`는 조건 없이 늘 씁니다.
- 장 밖에 절을 두지 않습니다.

### 관련 규칙

- `structure-define-shared-behavior-once`: 두 화면 이상이 쓰는 규칙과 글의 내용과 링크

참고: [Nielsen Norman Group: 역피라미드 글쓰기](https://www.nngroup.com/articles/inverted-pyramid/),
[Write the Docs 원칙: 훑어보기](https://www.writethedocs.org/guide/writing/docs-principles/#skimmable).

**Correct (요약부와 네 장, 구역 절 순서를 갖춘 화면 설계서 틀입니다. 복사해 시작합니다):**

<<< ../examples/structure-order-screen-docs-for-two-readers/01-correct.markdown
