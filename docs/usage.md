# Usage

스킬 연결과 프로젝트 적용 방법을 정리합니다.

## 스킬 연결

이 설치 예시는 `~/.agents/skills/`를 스캔하는 에이전트 환경을 기준으로 합니다.
저장소를 받은 뒤 스킬 폴더를 연결합니다.

```sh
git clone https://github.com/nomeehej/agent-conventions.git
cd agent-conventions

mkdir -p ~/.agents/skills
ln -s "$PWD/skill" ~/.agents/skills/conventions
```

이미 `conventions`가 있다면 기존 연결을 확인하고 백업한 뒤 교체합니다.
연결을 마치면 에이전트를 재시작합니다.
스킬의 검사 스크립트 `check.ts`는 Node 22.18.0 이상에서 실행합니다.

## 프로젝트에 적용

프로젝트의 `AGENTS.md`에 작업별 스킬을 적습니다.

```markdown
## 코딩 컨벤션

- React와 TSX 작업은 `convention-react`를 사용합니다.
- TypeScript 작업은 `convention-typescript`를 사용합니다.
- CSS 작업은 `convention-css`를 사용합니다.
- 주석만 추가하거나 고치는 작업은 `convention-comment`를 사용합니다.
- 서버의 주소, 업무 동작, 쿼리, 표 작업은 `convention-server`를 사용합니다.
- 테스트 설계, 작성, 검토는 `convention-testing`을 사용합니다.
- Figma 라이브러리 구성과 디자인 구현은 `convention-figma`를 사용합니다.
- Storybook을 쓰는 프로젝트의 story와 설정은 `convention-storybook`을 사용합니다.
- 설계서 작성, 질문 정리, 단계 보고는 `convention-blueprint`를 사용합니다.
```

프로젝트에는 작업을 담당하는 스킬을 지정합니다.
함께 필요한 스킬은 각 스킬의 companion 선언에 따라 활성화됩니다.

## 함께 읽는 스킬

- TypeScript와 CSS 작업은 Comment를 항상 함께 읽습니다.
- React 작업은 TypeScript를 항상 함께 읽고 스타일을 바꾸면 CSS도 읽습니다.
- Figma 작업은 바뀌는 범위에 따라 React와 CSS를, story나 design 링크를 바꾸면 Storybook을 함께 활성화합니다.
- Storybook은 TypeScript를 함께 읽고 story가 렌더하는 JSX를 바꾸면 React, 문맥 CSS를 바꾸면 CSS, `play` 단언이나 접근성 설정, story 테스트 project를 바꾸면 Testing을 켭니다.
- 순수 CSS 작업에서는 TypeScript를 자동으로 켜지 않습니다.
- Server는 TypeScript를 항상 함께 읽습니다.
- Testing은 TypeScript를 함께 읽고 React 렌더, 실제 스타일, 서버 코드를 바꿀 때만 해당 companion을 켭니다.
- 테스트에서 CSS를 단언하거나 locator를 쓴 것만으로는 React, CSS를 활성화하지 않습니다.
- Blueprint는 Figma를 근거 자료로 읽을 때 Figma를, 설계서에서 테스트 케이스를 뽑을 때 Testing을 함께 활성화합니다.

테스트 규칙은 [Testing](../skill/testing/SKILL.md)에서 읽습니다.
테스트 추가 여부와 IA 번호, 케이스 ID, 제목 언어, 결과서 형식은 프로젝트 계약을 따릅니다.

## 테스트를 작성하는 흐름

1. [범위와 배치](../skill/testing/rules/01-02-scope-assign-a-primary-layer-and-check-wiring.md)에서 사례가 시작하는 것에 따라 unit, component, integration, 앱 E2E의 층을 정합니다.
   smoke는 배포한 산출물의 대표 진입, sanity는 변경점과 인접 흐름의 선별입니다.
   둘은 테스트 층과 구분합니다.
2. [시나리오와 기대값](../skill/testing/rules/02-01-case-describe-one-observable-behavior.md)에서 조건, 행동, 결과를 문장으로 먼저 적습니다.
   integration과 E2E는 그 문장을 `Given`, `When`, `Then` 함수에 넘깁니다.
   함수 파일이 없으면 같은 절의 예제를 러너에 맞게 복사합니다.
   설정, handler, story 선언에는 단계를 두지 않습니다.
   같은 절의 표로 층마다 남기는 사례를 정합니다.
   기존 사례는 남김, 합침, 내림, 지움으로 판정하고 지우기 전에 증거를 적습니다.
3. [데이터와 격리](../skill/testing/rules/03-01-data-build-small-valid-typed-fixtures.md)에서 화면이 읽는 값, 참조 관계, 날짜를 명시합니다.
   Kubb faker를 써도 관찰되는 값은 직접 덮고 seed를 기본 작성 절차로 요구하지 않습니다.
4. [네트워크 경계](../skill/testing/rules/06-04-network-compose-generated-contracts-through-owned-builders.md)의 생성 DTO와 faker → 소유 builder → endpoint handler 순서로 조립합니다.
   공유 registry를 브라우저 worker와 Node bridge에 연결하고 spec에는 사례의 차이만 둡니다.
5. 부품 하나의 상태는 [컴포넌트 테스트](../skill/testing/rules/09-01-component-assert-the-state-each-action-reaches.md)에서 확인합니다.
   조작이 만든 상태는 같은 사례에서 단언하고 접근성 위반은 실패로 둡니다.
   기본 도구는 실제 브라우저에서 실행하는 Vitest와 Testing Library입니다.
   흉내 낸 DOM에서 실행하면 [그 환경이 계산하는 결과만](../skill/testing/rules/04-03-vitest-assert-only-what-a-simulated-dom-computes.md) 단언합니다.
   Storybook의 story로 테스트하는 프로젝트는 [story 테스트](../skill/storybook/rules/06-01-test-run-every-story-as-a-test.md)를 따릅니다.
6. 서버의 엔드포인트는 [서버와 API 테스트](../skill/testing/rules/10-01-server-call-the-app-in-process.md)에서 프로세스 안에 앱과 실제 DB를 올립니다.
   사례는 처리 분기마다 하나씩 둡니다.
   응답, 남은 상태, 밖으로 나간 호출을 확인합니다.
7. 구역의 상태 조합은 integration에, 실제 앱 진입과 화면 연결은 E2E에 둡니다.
   수집 목록과 실제 실행을 구분하고 [검증과 결과 보고](../skill/testing/rules/08-02-verification-report-failures-flakes-and-executed-scope.md)에 실행 범위를 남깁니다.

생성 파일의 이름과 결과서 파서는 프로젝트 계약을 사용합니다.
네트워크 예제의 소유 builder, registry와 fixture는 같은 주문 계약으로 연결됩니다.
실제 앱 경계는 소비 프로젝트가 제공합니다.

## 규칙을 읽는 순서

TypeScript, React, CSS, Comment, Server는 `SKILL.md`에 모든 규칙의 요지가 있어, 필요한 규칙의 원문만 더 읽습니다.
나머지 스킬은 변경 범위를 판정하고, 인덱스를 끝까지 훑은 뒤 해당하는 규칙을 읽습니다.

| 순서 | 문서 | 읽는 범위 |
| --- | --- | --- |
| 1 | `SKILL.md` | 변경 범위와 활성화할 스킬 판정 |
| 2 | `RULES_INDEX.md` | 규칙마다 한 줄로 적힌 적용 조건 전체 |
| 3 | `contracts/<id>.md` | 해당하는 규칙의 계약 |
| 4 | `rules/NN-MM-<id>.md` | `CRITICAL`, `HIGH`는 원문 전체, `MEDIUM`은 판단이 모호할 때 |

작업 범위가 바뀌면 규칙을 다시 선택합니다.
마무리할 때 변경 내용을 적용한 규칙과 대조합니다.
전체 검토를 요청받으면 규칙 원문을 순서대로 읽습니다.
설계 배경과 측정 결과, 검증의 한계는 [Progressive loading](research/progressive-loading.md)에 기록합니다.

## 문제 해결

| 증상 | 확인할 것 |
| --- | --- |
| 에이전트가 스킬을 찾지 못함 | 스킬 폴더 연결과 에이전트 재시작 여부 |
| 불필요한 규칙까지 적용 | `appliesWhen`의 제외 조건, 실제 변경 범위, `reviewWith`의 자동 적용 여부 |
| 인덱스나 계약 수정이 되돌아옴 | 생성물 대신 `rules/*.md`를 수정했는지 확인 |
| 규칙이 선택된 이유가 불분명 | 해당 규칙 frontmatter의 `appliesWhen` 확인 |
