---
title: Derive Checks from State Tables
titleKo: 상태 표 기반 테스트 시나리오 도출
impact: HIGH
impactDescription: 설계서의 상태 표와 시나리오 표가 곧 테스트 케이스가 되어 테스트가 설계서와 따로 늘어나지 않게 합니다
appliesWhen:
  - 설계서의 상태 표나 흐름에서 테스트 케이스나 story를 뽑을 때
  - 화면 설계서의 `Scenarios` 표를 쓰거나 고칠 때
  - 단계별 검사 명령을 시나리오 ID로 정할 때
requiresSelected: testing/case-describe-one-observable-behavior, testing/network-override-transport-and-keep-owned-logic-real
tags: stage, check, testing, story, scenario
---

## Derive Checks from State Tables

**Impact: HIGH (설계서의 상태 표와 시나리오 표가 곧 테스트 케이스가 되어 테스트가 설계서와 따로 늘어나지 않게 합니다)**

완료 기준은 구현 전에 화면 설계서에 시나리오로 적습니다.
테스트를 따로 생각해 내지 않고 설계서의 표에서 뽑습니다.
시나리오 ID가 설계서와 테스트를 잇습니다.

### 구성

| 설계서 항목 | 내용 | 테스트 |
| --- | --- | --- |
| `Loading, empty and errors`의 `상태별 화면` | 구역마다 대기, 빈 값, 실패와 `검사` 칸의 ID | 그 상태를 덮는 케이스 |
| `Data and API`의 `mock 사례` | `사례`, `API`, `변경 값`, `검사` | 케이스가 덮어쓰는 handler |
| `Errors`의 응답별 오류 표 | 코드마다 `반응`, `화면 문구`, `검사` 칸 | 그 응답을 mock으로 덮어쓰는 케이스 |
| `Validation` | 입력 규칙마다 `검사` 칸의 ID | 그 규칙을 어기는 입력의 케이스 |
| `Permissions` | 역할별 화면과 권한 미보유 시 화면 | 역할마다 다른 화면과 권한 없는 화면을 덮는 케이스 |
| `Responsive` | 폭 범위 행 | 그 폭에서 달라지는 구역을 덮는 케이스 |
| 구역 절의 흐름 갈래 | 조작 하나 | 케이스의 `When` 하나 |
| `Scenarios` 표 한 행 | `ID`, `구역`, `태그`, `시나리오` | 케이스 하나. 제목 `[ID] 문장` |
| `단계별 검사 명령` | 그 단계의 케이스를 선택하는 명령 | `--grep 'CPL-01'` |

### 시나리오

`Scenarios`는 `Check` 아래 테스트 파일마다 표 하나입니다.
표의 이름 줄에 테스트 파일 경로를 적습니다.
예: `` **`test/1-coupon-list/1.1-coupon-list.integration.spec.ts` 시나리오** ``
화면 하나를 열고 API를 mock으로 덮는 시나리오는 `integration` 파일에 둡니다.
앱으로 진입하거나 화면 사이를 오가는 시나리오는 `e2e` 파일에 둡니다.
층은 파일 이름에 드러나므로 표에 층 칸을 두지 않습니다.
표 안은 ID 순서로 둡니다.

| 칸 | 쓰는 법 |
| --- | --- |
| `ID` | 화면 약어와 세 자리 번호 `CPL-016`. 십의 자리가 `Plan`의 단계 순서. 1단계는 `CPL-00x`, 2단계는 `CPL-01x`. 정한 ID는 바꾸지 않음 |
| `구역` | 그 규칙을 적은 절. 대기와 오류 경계는 `[Loading, empty and errors](#loading-empty-and-errors)`나 그 상태를 보이는 구역, 빈 값은 보이는 구역, 응답 코드는 `[Errors](#errors)`, 입력 검사는 `[Validation](#validation)`, 역할은 `[Permissions](#permissions)`, 조회 인자는 `[Data and API](#data-and-api)`, 폭은 `[Responsive](#responsive)`가 있으면 그 절이고 없으면 구역 |
| `태그` | 우선순위 `high`, `mid`, `low` 하나. 빈 값과 실패는 `negative`, 그림 비교는 `visual`을 쉼표로 덧붙임 |
| `시나리오` | 테스트 제목의 문장 그대로. `~합니다`, `~입니다`로 끝나는 한 문장 |

다른 표와 본문은 시나리오를 ID 글자 `CPL-016`으로 가리킵니다.

### 유의 사항

- 상태 낱말은 대기, 빈 값, 실패, 성공입니다. 설계서와 테스트 제목에 같은 낱말을 씁니다.
- 구현 전에 케이스를 먼저 쓰면 `test.fixme`에 `Plan` 단계 번호를 적어 묶어 두고 그 단계의 `Done` 보고에서 풉니다.
- 수집 0건은 통과가 아닙니다. 검사 명령은 `--list`로 케이스 수부터 확인합니다.
- 설계서와 테스트의 ID, 문장, 태그는 `check-scenarios.mjs`로 대조합니다.

### 관련 규칙

- `testing/case-describe-one-observable-behavior`: 케이스 제목과 `Given`, `When`, `Then`의 꼴
- `testing/network-override-transport-and-keep-owned-logic-real`: API 응답을 덮고 실제 화면에서 단언하는 법
- `stage-split-work-into-gated-stages`: 단계와 검사 명령

참고: [Martin Fowler: Given When Then](https://martinfowler.com/bliki/GivenWhenThen.html),
[Martin Fowler: Specification By Example](https://martinfowler.com/bliki/SpecificationByExample.html).

**Incorrect 1 (상태 표에 검사 칸이 없고 검사 명령이 눈으로 하는 확인이라 테스트가 설계서와 따로 늘어납니다):**

<<< ../examples/stage-derive-checks-from-state-tables/01-incorrect.markdown

**Correct 1 (상태 표와 mock 사례에 시나리오 ID를 적고 테스트 파일 이름의 시나리오 표에 테스트 제목과 같은 문장을 씁니다):**

<<< ../examples/stage-derive-checks-from-state-tables/02-correct-1.markdown [docs/design/coupon-list.md]

<<< ../examples/stage-derive-checks-from-state-tables/02-correct-2.test.ts [test/1-coupon-list/1.1-coupon-list.integration.spec.ts]

**Correct (설계서의 시나리오 표와 테스트 제목을 대조합니다. 프로젝트의 `script/blueprint/`에 복사합니다):**

<<< ../examples/stage-derive-checks-from-state-tables/03-correct.mjs
