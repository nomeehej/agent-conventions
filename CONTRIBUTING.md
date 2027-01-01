# 규칙 고치기

`skill/` 아래 컨벤션 규칙을 수정, 추가하는 기여자용.
컨벤션을 쓰기만 한다면 [적용 방법](./docs/usage.md).

가장 흔한 사고는 생성물을 직접 고치는 것입니다.
규칙 정본은 `rules/*.md`입니다.
`RULES_INDEX.md`, `contracts/*.md`는 build가 매번 다시 만듭니다.
라우터, 메타데이터, 라우팅 오라클도 직접 수정하는 입력입니다.
역할은 1절에 정리했습니다.

`typescript`, `react`, `css`, `comment`, `server`, `testing`, `figma`, `storybook`은 두 층 구조라 아래 1.1절을 따릅니다.

---

## 목차

1. [스킬 구조](#1-스킬-구조): 파일별 역할과 정본 여부
2. [규칙 추가 절차](#2-규칙-추가-절차): 여섯 단계
3. [Rule frontmatter](#3-rule-frontmatter): 키 레퍼런스
    - 3.1 [appliesWhen 작성 기준](#31-applieswhen-작성-기준)
    - 3.2 [requiresSelected와 reviewWith](#32-requiresselected와-reviewwith)
    - 3.3 [낱말 선택](#33-낱말-선택)
    - 3.4 [짧게 읽히는 규칙](#34-짧게-읽히는-규칙)
    - 3.5 [문장 기준](#35-문장-기준)
4. [배치 기준](#4-배치-기준): 어느 skill에 둘 것인가
5. [명령](#5-명령): 재생성과 검증
6. [함께 갱신할 문서](#6-함께-갱신할-문서)

---

## 1. 스킬 구조

```text
skill/<이름>/
  SKILL.md            에이전트 라우터. 변경 판정 후 규칙 선택
  metadata.json       버전, 개요, companion 활성화 계약
  rules/
    _sections.md      섹션 순서, Impact, 설명. 괄호 안이 파일명 prefix
    _template.md      새 규칙 템플릿
    NN-MM-*.md        규칙 정본. 번호는 사람용 탐색 표지고 규칙 ID에는 안 들어갑니다
  examples/<규칙 ID>/ 규칙이 <<< 줄로 불러오는 예제 파일
  routing-evals.json  시나리오별로 걸려야 할 규칙의 테스트 오라클
  sample/             완성된 결과물 한 벌. blueprint만 둡니다. 로드 경로 밖입니다
  check.ts            검사 스크립트. blueprint는 설계서 폴더, comment는 주석의 상자, typescript는 if의 형식을 봅니다. 로드 경로 밖입니다
  RULES_INDEX.md      생성물
  contracts/*.md      생성물
```

정본은 `rules/*.md`, `examples/<규칙 ID>/*`, `rules/_sections.md`, `rules/_template.md`, `metadata.json`,
`SKILL.md`, `routing-evals.json` 일곱 가지입니다. `blueprint`에는 `sample/`과 `check.ts`가, `comment`에는 `check.ts`가 더해집니다.

생성물은 `RULES_INDEX.md`, `contracts/*.md` 둘입니다.
직접 고치면 `check:generated`가 실패합니다.
고친 내용은 다음 build에서 사라집니다.

`react`, `typescript`, `css`, `comment`, `server`, `testing`, `figma`, `storybook`, `blueprint` 아홉 가지를 지원합니다.

### 1.1 두 층 스킬

```text
skill/typescript/
  SKILL.md            앞부분은 손으로 쓰고, 표시 사이의 규칙 목록은 build가 채웁니다
  rules/NN-MM-*.md    규칙 정본. 요지, 기준, 예제의 코드가 한 파일에 있습니다
  check.ts            검사 스크립트
  check/NN-MM.ts      규칙 하나의 검사. `--rule`로 켭니다
  RULES_INDEX.md      모든 요지가 SKILL.md에 있다는 안내 한 줄
```

`SKILL.md`의 앞부분은 범위와 용어, 함께 여는 스킬, 마무리 확인의 순서입니다.
마무리 확인의 질문은 7개까지입니다.
검사가 보는 규칙 앞까지는 7,000자를 넘지 않게 합니다.

규칙 파일의 틀은 다음과 같습니다.

````markdown
---
layer: full
readWhen: 원문을 읽어야 하는 상황. `~할 때`로 끝맺습니다
---

# 한국어 제목

요지를 한 문장에서 세 문장으로 씁니다.

```ts
// 글만으로 모양이 떠오르지 않는 규칙에만 두는 짧은 바른 예
```

기준의 표와 예외를 씁니다.

**Incorrect 1 (무엇이 문제인지 `~합니다`로):**

```ts
```

**Correct 1 (무엇이 좋아졌는지 `~합니다`로):**

```ts
```
````

| 키 | 필수 | 설명 |
| --- | --- | --- |
| `layer` | 필수 | `check`는 도구가 전부 확인하는 규칙, `brief`와 `full`은 판단이 남는 규칙입니다. `full`은 상황에 따라 원문을 읽습니다 |
| `readWhen` | `full`만 | 원문을 읽을 상황 |
| `checkedBy` | `check`는 필수 | 지금 확인하는 도구. `brief`, `full`에 적으면 일부만 확인한다는 뜻입니다 |

`SKILL.md`의 목록은 `checkedBy`가 없는 규칙, 있는 규칙, `layer: check` 규칙의 차례입니다.
`check` 규칙은 요지의 첫 줄과 도구만 적습니다.
`checkedBy`를 단 규칙이 없으면 검사가 보는 규칙의 제목과 안내를 적지 않습니다.

제목은 `# ` 한 줄이며, 번호의 앞자리는 섹션이고 파일명의 첫 낱말이 prefix입니다.
다른 규칙은 `3.8`처럼 번호로 가리키고 다른 스킬은 `comment 4.1`처럼 스킬 이름을 앞에 적습니다.
`validate`가 없는 번호와 위 계층의 번호를 막습니다.
잘못된 예와 바른 예는 두 쌍까지 두고, 셋째부터는 다른 예외를 보여 주는 경우에만 둡니다.
`npm run lint:examples`와 `npm run typecheck:examples`는 코드 블록을 임시 폴더에 꺼내 확인합니다.
3절의 `appliesWhen`, 시나리오, `**Impact:**` 항목은 두 층 스킬에 없습니다.
요지 아래의 짧은 예는 `ts`, `tsx`, `css`, `sql`, `json`, `html` 코드 블록이며, 계층은 `SKILL.md`의 `함께 여는 스킬`이 정합니다.
그 절에서 backtick으로 적은 `convention-<이름>`은 항상 여는 스킬이고, 조건이 있는 스킬은 backtick 없이 적습니다.

- Testing의 integration, E2E 실행 예제는 `Given("...")`, `When("...")`, `Then("...")` 함수로 조건, 행동, 결과를 드러냅니다.
  한 테스트에서 각 단계는 한 번씩만 씁니다.
  unit, 컴포넌트, 골든 예제는 단계 함수 없이 빈 줄로 준비, 실행, 단언을 나눕니다.
  예제의 테스트 제목과 단계 문장은 `~합니다`, `~입니다`로 끝냅니다.
  `test/testing.test.ts`가 검사합니다.
  층은 러너가 아니라 예제 첫 줄의 파일 경로로 구분합니다.
  이름에 `.integration.`, `.e2e.`가 있으면 integration, E2E 예제입니다.
  handler, story, 러너 설정 선언에는 단계를 붙이지 않습니다.
  생성 API 예제는 Kubb 계약과 소유 mock, handler, 소비 fixture의 파일을 나눠 보여 줍니다.

### 1.2 검사 추가

comment와 typescript의 `check.ts`에 `--rule 3.8,4.3`을 주면 번호마다 `check/NN-MM.ts`의 검사를 더합니다.
`--rule`이 없으면 새 검사는 돌지 않습니다.

1. `skill/<종류>/check/03-08.ts`에서 `findFaults`를 내보냅니다. 타입은 `skill/check-kit/rules.ts`의 `RuleCheck`입니다.
2. `findFaults`는 파일 하나(`path`, `source`, `program`, `comments`)를 받아 위반마다 `start`와 `message`를 반환합니다.
   `path`는 작업 폴더를 기준으로 `/`로 나눈 경로입니다. CSS 파일에는 `program`이 없습니다.
   트리는 `check-kit/tree.ts`의 `visitNodes<Node>`로 돌고 `Node`는 `oxc-parser`의 타입입니다. 괄호는 트리에 남지 않습니다.
3. `message`는 고치는 방법과 짧은 예를 담은 한 줄입니다.
   경로, 줄 번호, 규칙 번호, 규칙 파일의 경로는 `check-kit`이 붙입니다.
4. 시험 파일은 만들지 않습니다.
   `test/rule-check.test.ts`가 규칙 파일의 `ts`, `tsx`, `css` 예제로 확인합니다. `Incorrect`는 묶음마다 걸려야 하고 `Correct`는 걸리지 않아야 합니다.
   예제의 `// 경로` 줄이 `path`이며, 한 블록에 파일이 둘이면 따로 검사합니다.
   파일 하나만 보고 판단할 수 없는 묶음은 실패 문구의 이름을 `export const unseenExamples = ["02-incorrect"];`로 빼고 그 이유를 상자에 적습니다.
   걸려야 하는 예제가 남지 않으면 규칙 파일에 예제를 더합니다.
5. `check.ts`가 없는 스킬은 `check-kit/command.ts`의 `runRuleCommand`를 부르는 `check.ts`를 만듭니다.
6. 한 스킬의 검사들이 함께 쓰는 코드는 그 `check/` 폴더에 번호 없는 파일로 둡니다. 모든 스킬이 쓰는 코드만 `check-kit/`에 둡니다.
   검사의 결과를 저장하는 도구는 `check.ts`, `check/`, `check-kit/`의 변경을 모두 확인합니다.

`check.ts`와 검사는 `node`로 바로 실행합니다.
타입만 지우면 도는 문법을 쓰고 `import`에 `.ts`를 적으며, 타입은 `import type`으로 가져옵니다.

---

## 2. 규칙 추가 절차

두 층 스킬은 1.1의 틀로 `rules/*.md` 하나를 만들고 build합니다.
아래 절차는 나머지 skill에 적용합니다.

1. `rules/_sections.md`에서 섹션을 정합니다.
   제목 괄호 안이 파일명 prefix입니다.
2. `rules/_template.md`를 `rules/<NN>-<MM>-<prefix>-<설명>.md`로 복사합니다.
   `NN`은 섹션 번호, `MM`은 섹션 안 규칙 번호로 둘 다 0을 채운 두 자리입니다.
   규칙 ID 참조는 중간 삽입으로 번호가 밀려도 깨지지 않습니다.
   규칙 ID가 번호를 뺀 `<prefix>-<설명>`이기 때문입니다.
   번호는 섹션 안에서 1부터 연속해야 합니다.
   `validate`가 검사합니다.
3. frontmatter를 채웁니다.
   `appliesWhen`은 관찰 가능한 변경으로 씁니다.
4. 본문을 씁니다.
   규범과 예외를 첫 예시 라벨 앞에서 끝냅니다.
5. `routing-evals.json`에 걸리는 시나리오를 넣습니다.
6. [5절](#5-명령) 명령으로 재생성하고 검증합니다.

주의할 것.

- `## 1. Ownership and Boundaries (ownership)` 섹션이면 파일명은 `ownership-*.md`입니다.
- 첫 예시 라벨 뒤에는 `Incorrect` / `Correct` 라벨, `<<<` 줄, 빈 줄만 옵니다.
  `contracts/*.md` 생성기가 첫 예시 앞부분을 규범으로 뽑고 `MEDIUM`은 그 뒤 첫 짝(또는 첫 Correct)만 덧붙이기 때문입니다.
- `Correct`는 하나 이상 있어야 합니다.
  `Incorrect`는 선택입니다.
  도구 설정처럼 "이렇게 씁니다"만 있고 대비가 뜻이 없는 규칙은 `Correct`만 둡니다.
- 예제 코드는 `examples/<규칙 ID>/` 아래 실제 파일입니다.
  라벨 다음 줄에 `<<< ../examples/<규칙 ID>/01-incorrect.tsx`로 불러옵니다.
  파일 이름은 `NN-incorrect.tsx`, `NN-correct.css`처럼 예제 순번과 종류입니다.
  한 라벨에 블록이 둘 이상이면 `NN-correct-1.tsx`, `NN-correct-2.css`입니다.
  `validate`와 `build`가 같은 `<<<` 문법을 읽습니다.
  에이전트 산출물에는 코드 펜스로 들어갑니다.
- 핵심 줄은 파일 안에서 Shiki 줄 표기로 가리킵니다.
  표시할 줄 바로 앞에 `// [!code error]`(Incorrect), `// [!code ++]`(Correct) 주석 줄을 둡니다.
  CSS는 `/* [!code error] */`, 텍스트는 `# [!code error]`.
  주석은 에이전트 산출물에서 지워집니다.
  짝을 처음 만들 때는 서로 다른 줄에 표기를 두고 뜻이 없는 줄은 뺍니다.
- 한 쌍은 한 변수만 바꿉니다.
  `Incorrect`와 `Correct`는 그 규칙이 정하는 것 하나만 달라야 독자가 무엇이 규칙인지 짚습니다.
  이름, 구조, 무관한 코드를 함께 바꾸지 않습니다.
- 예시 차례는 **짝 → 홀로 선 Incorrect → 홀로 선 Correct**입니다.
  짝은 `**Incorrect 1 (…):**` 바로 뒤에 `**Correct 1 (…):**`이 옵니다.
  번호는 1부터 차례로 붙습니다.
  같은 번호의 Incorrect, Correct가 짝입니다.
  같은 자리의 블록은 언어가 같습니다.
  `validate`가 이 차례를 검사합니다.
  Correct가 파일 여럿으로 나뉘면 블록이 Incorrect보다 많아도 됩니다.
  파일마다 예제 파일을 두고 `<<<` 줄을 잇습니다.
- 판단 순서나 방향을 그림으로 보일 때는 첫 `Incorrect` 앞 산문에 `mermaid` 펜스를 둡니다.
  에이전트는 원문을 읽습니다.
  산문에 둘 수 있는 펜스는 `mermaid`뿐입니다.
  도식은 두 종류만 씁니다.
  판단, 방향, 자리 선택은 `flowchart LR`, 호출과 데이터가 오가는 차례는 `sequenceDiagram`(참여자 4 이하, 메시지 6 이하).
  상태도, 클래스도는 쓰지 않습니다.
  규칙 도식의 복잡도 기준은 문자 격자 폭 125칸입니다.
  `npm run check:diagrams`로 확인합니다.
  판단 순서형은 `flowchart LR`로 그립니다.
  판단은 `q1{"안쪽 요소가<br>하나인가?"}`, 결과는 `r1("이름으로 하나씩 전달")`입니다.
  갈래는 `-- 예 -->`, `-- 아니요 -->`로 잇고 결과로 끝나는 갈래를 판단 바로 옆에 두어 이른 반환처럼 읽히게 합니다.
  색, 굵기 같은 꾸밈은 두지 않습니다.
  긴 라벨은 `<br>`로 두 줄로 나눕니다.
  폭이 본문보다 넓어지면 가로 스크롤이 생깁니다.
  라벨에 괄호 `()`를 넣지 않습니다.
  작성 검사의 beautiful-mermaid 격자가 괄호에서 글을 잘라 냅니다(`check:diagrams`가 잡습니다).
  `clsx()`는 `clsx`로 적거나 표 칸에 둡니다.
- 나열은 어디서나 쉼표로 잇습니다.
  가운뎃점(`·`)은 쓰지 않습니다.
- 규범이 두 주제 이상이면 `###` 소제목으로 가릅니다.
  설명과 표만 이어지면 어디서 주제가 바뀌는지 읽는 사람이 놓칩니다.
- `Correct`는 저장소 전체 규칙을 지킵니다.
  다른 스킬 규칙도 포함합니다.
  `rule-discipline.ts`가 잡는 교차 위반(`mutateAsync` 없는 `try`, `li onClick`, 리터럴 폴백, 손으로 쓴 `sort`, `reduce`, 블록 주석, 스택 밖 이름 등)은 `validate`가 막습니다.
  주석의 상자는 `skill/comment/check.ts`가, `if`의 형식과 빈 줄은 `skill/typescript/check.ts`가 봅니다.
  두 검사는 `npm run test`에서 이 저장소의 코드에도 적용됩니다.
  예제에는 그 규칙과 관계없는 상자를 두지 않습니다. 상자가 많으면 규칙이 보이려는 차이가 묻히기 때문입니다.
  예제에 상자를 두면 모양과 문장은 `comment`의 규칙을 따릅니다. 같은 설명이 짝이 되는 예제에도 맞으면 같은 상자를 둡니다.
  상자의 열은 `node skill/comment/check.ts --fix <파일>`로 맞춥니다.
  `test/typescript-check.test.ts`가 `Correct` 예제 전부와 저장소 코드에 돌립니다.
  `Correct` 예제 파일은 `npm run lint:examples`가 규칙이 보여 주는 biome, stylelint 설정 그대로 검사합니다.
  규칙이 lint 설정으로 표현된다는 증명입니다.
  `Incorrect` 예제는 규칙 없이 문법만 검사합니다.
  `npm run typecheck:examples`는 같은 파일을 실제 스택 패키지의 타입으로 검사합니다.
  import 없이 쓰는 이름과 `@/` 모듈은 `skill/examples.d.ts`에 실제 타입으로 선언합니다.
  이 파일이 예제 세계관의 스키마입니다.
  새 예제는 거기 있는 이름과 필드를 쓰고 없는 것은 거기에 더합니다.
  파일 하나에 파일 여럿을 담지 않습니다.
  파일마다 예제 파일을 나누고 `<<<` 줄을 잇습니다.
  `Incorrect`는 잘못을 보여 주려고 세계관에 없는 이름을 만들어도 됩니다.
  선언하면 잘못이 선언에 가려집니다.
  CSS 예제 세계에는 테마가 없습니다.
  여러 파일이 쓰는 값만 `--app-*` 토큰입니다.
  한 파일에서만 쓰는 색은 원시 값으로 적습니다.
  다크 모드가 있는 스타일시트는 css `values-switch-themes-by-changing-token-values` 예제뿐입니다.
  테마 값을 다루는 상태 예제(`useThemeStore`)는 스타일을 바꾸지 않습니다.
  함수 밖 `return` 조각처럼 혼자서는 파싱되지 않는 예제는 감싸지 않습니다.
  `skill/examples.tsconfig.json`과 `skill/examples.biome.json`의 제외 목록에 같은 파일을 적습니다.
  JSX 자식 자리에서는 줄 표기를 `{/* [!code ++] */}`로 씁니다.
  biome이 `//` 글자를 JSX 텍스트로 봅니다.
- 라벨 괄호 안 문장에는 코드에 보이는 내용만 적습니다.
  규칙 문장을 되풀이하지 않습니다.
- 라벨 괄호 안 문장은 규범 산문과 같은 합쇼체로 씁니다.
  예시 제목으로 서는 자리라 명사 종결이 섞이면 목록이 끊겨 읽힙니다.
  `validate`가 모든 예시 제목이 `~니다`로 끝나는지 검사합니다.
- 모든 규칙은 최소 한 시나리오에서 걸려야 합니다.
- 문단은 문장 단위로 끊고 120칸을 넘기지 않습니다.
  `validate`가 넘는 줄을 막습니다.
  줄바꿈은 diff를 위한 것입니다.
  화면에서는 한 문단으로 이어집니다.
- 빈 줄은 판단 하나가 끝날 때만 둡니다.
  문단 하나가 판단 하나입니다.
  한 문장 문단은 바로 뒤의 표, 흐름도, 예제를 소개하는 안내문일 때만 둡니다.
  산문이 이어지는데 문장 하나를 따로 두면 화면에서 행간이 갑자기 벌어져 끊겨 읽힙니다.
  앞뒤 문단에 붙입니다.
  한글은 두 칸으로 셉니다.
  `.editorconfig`의 `max_line_length`도 같은 값입니다.
- 예제 파일과 코드 펜스 안 인덴트는 탭입니다.
  `biome.json`의 `indentStyle`과 맞춥니다.
  inline snapshot 문자열 안은 러너가 직렬화한 공백 그대로 둡니다.
  탭으로 바꾸면 snapshot이 어긋납니다.
- `**Impact:`로 시작하는 줄은 한 줄로 유지합니다.
  build가 그 형태로 파싱합니다.

---

## 3. Rule frontmatter

```markdown
---
title: Rule Title Here
titleKo: 사람이 화면에서 읽을 한국어 제목
impact: MEDIUM
impactDescription: 이 규칙을 지키면 무엇이 달라지는지 한 문장
appliesWhen:
  - 이 규칙이 걸리는 변경 조건 항목. `~할 때`로 끝맺습니다
  - 제외: 걸리지 않는 조건
requiresSelected: 함께 반드시 걸리는 rule-id, companion-skill/cross-rule-id
requiredOnCompletion: true
reviewWith: 함께 다시 판단할 rule-id, companion-skill/cross-rule-id
tags: tag1, tag2
---
```

| 키 | 필수 | 의미 |
| --- | --- | --- |
| `title` | 필수 | 영어 제목 |
| `titleKo` | 필수 | 한국어 제목 |
| `impact` | 필수 | `CRITICAL`, `HIGH`, `MEDIUM`. 사람에게는 중요도, 에이전트에게는 읽는 범위입니다. `CRITICAL`, `HIGH`는 contract에 원문 링크만 실어 설명과 예제를 전부 읽게 합니다(`CRITICAL`은 마무리 때 다시 대조). `MEDIUM`은 contract에 규범과 첫 `Incorrect`, `Correct` 짝을 싣습니다 |
| `impactDescription` | 필수 | 한국어 영향도 설명. 본문 `**Impact:**` 줄과 일치해야 하고 `contracts/*.md`로 나갑니다 |
| `appliesWhen` | 필수 | `- ` 조건 항목 리스트 또는 한 줄 스칼라. 항목이면 라우팅 문장은 이어 붙여 자동 생성됩니다. 라우팅 문장은 한 줄 160자 |
| `requiresSelected` | 선택 | 걸리면 target도 반드시 함께 적용 |
| `reviewWith` | 선택 | 자동 선택이 아니라 다시 판정하라는 재평가 힌트 |
| `requiredOnCompletion` | 선택 | 마무리 시 항상 적용. 지금은 `blueprint`의 `stage`, `verify` 규칙 하나씩 씁니다. 모든 `SKILL.md` 3절이 `completionGate` 지시를 싣습니다 |
| `tags` | 선택 | 검색용 |

`titleKo`는 영어 제목의 직역이 아니라 같은 뜻의 자연스러운 한국어 명사구로 씁니다.
`~합니다`로 끝나는 문장으로 쓰지 않고 배치, 분리, 금지, 순서, 기준처럼 행위나 대상을 가리키는 명사로 맺습니다.
`금지`는 적용 범위 안에 예외가 없는 규칙에만 씁니다.
코드 식별자는 영어로 남깁니다.
그 규칙이 무엇을 보고 판정하는지가 제목에 드러나야 합니다.
`z-index` 규칙이면 제목에 `z-index`가 있어야 사람이 목록에서 찾습니다.

```markdown
title: Use Named Handlers Instead of Hiding Logic in JSX
titleKo: JSX 안 로직의 이름 붙인 핸들러 분리
```

한국어 문장은 yoonmoon 플러그인의 `proofread`로 맞춤법을, `humanize`로 어색한 표현을, `restyle`로 문체를 점검합니다.
제안은 기술적 의미와 합쇼체를 유지하는 범위에서 적용합니다.
한국어 문장은 문서와 코드 주석 모두 합쇼체(`~합니다`, `~입니다`)로 씁니다.
규칙 본문, `_sections.md`, `metadata.json`, `SKILL.md`, `AGENTS.md`, `docs/`의 문서, 예제와 저장소 코드의 주석이 모두 해당합니다.
제목, 표 칸, 목록의 이름처럼 명사구로 쓰는 자리는 명사구로 둡니다.
`~한다`, `~이다`로 끝나는 문장은 `test/tone.test.ts`가 막습니다.
루트 `README.md`는 영어로 프로젝트 목적과 구성을 설명합니다.
설치와 적용 절차는 [Usage](./docs/usage.md)에 둡니다.
코드 주석의 위치, 모양, 문장은 [skill/comment](./skill/comment/SKILL.md)를 따릅니다.
`appliesWhen`의 `~할 때`, `~경우`만 예외입니다.
이는 문체가 아니라 라우팅 문장을 만드는 규칙이라
`validate`가 강제합니다.

`appliesWhen`은 에이전트의 인덱스와 계약에만 나갑니다.
걸리는 조건은 `~할 때`로 끝맺습니다.
걸리지 않는 조건은 `제외:`로 시작해 `~경우`로 끝맺습니다.
조건이 둘이면 항목도 둘로 나눕니다.
한 항목에 쉼표로 이어 붙이지 않습니다.
이 셋은 문체가 아니라 라우팅 문장 생성 규칙입니다.
항목 순서가 곧 문장 순서입니다.
라우팅용 한 줄 문장은 항목을 마침표로 이어 붙여 자동 생성되기 때문입니다.

섹션도 한국어 제목이 필수입니다.
`rules/_sections.md`의 각 헤더 아래,
**`**Impact:**` 위**에 넣습니다.
`**Description:**` 뒤에 놓으면 description 값으로 삼켜집니다.

```markdown
## 1. Ownership and Boundaries (ownership)
**TitleKo:** 소유와 경계
**Lead:** 레이어 구분, 파일 이름, 역할 폴더, 가져오기 방향, 라우트 프레임과 그룹, 화면 전용 훅과 라이브러리 생명주기
**Impact:** CRITICAL
**Description:** …
```

`**Lead:**`는 섹션이 다루는 주제를 쉼표로 이은 명사구 한 줄입니다.

### 3.1 appliesWhen 작성 기준

규칙의 결론을 반복하지 않습니다.
diff나 요청에서 관찰 가능한 조건을 씁니다.
관찰 가능한 조건으로 포함 범위를 좁힙니다.
혼동하기 쉬운 비적용 사례는 `제외:`로 적습니다.
조건이 모호하다는 이유로 관련 기술을 언급하는 모든 변경까지 포함하지 않습니다.

```yaml
# 나쁨 — 규칙의 결론을 반복
appliesWhen: 핸들러를 명명해서 써야 합니다.

# 좋음 — 언제 읽어야 하는지
appliesWhen: TSX event prop의 인라인 callback에 분기, 비동기 호출 또는 여러 동작을 추가, 수정할 때
```

조건을 바꾸면 `routing-evals.json`에도 적용 사례와 비슷하지만 적용되지 않는 사례를 넣습니다.
예상 선택 목록은 요청에 실제로 드러난 변경을 기준으로 정합니다.
규칙 수를 채우기 위해 무관한 규칙을 추가하지 않습니다.

### 3.2 requiresSelected와 reviewWith

| 항목 | `requiresSelected` | `reviewWith` |
| --- | --- | --- |
| 성격 | 논리적 필수 관계 | 재평가 힌트 |
| 자동 적용 | 적용 | 적용 안 함 |
| cross-skill | target의 companion까지 활성화 | 해당 없음 |
| 방향 | 단방향 | 단방향. 역방향 추론 금지 |

- 대상이 없으면 그 optional key를 생략합니다.
- 같은 target을 두 키에 중복해서 넣지 않습니다.
- 본문에서 다른 규칙을 백틱으로 가리키면 화면에서 열 수 있는 칩이 됩니다.
  없는 ID를 쓰면 빌드가 막힙니다.
  `validate`가 해석되는지 검사하기 때문입니다.
  `tooling` 규칙은 예외입니다.
  stylelint, biome 규칙 이름이 우리 prefix와 겹치기 때문에 검사를 건너뜁니다.
  그래서 `tooling` 본문에서 우리 규칙을 가리킬 때는 `css/…`처럼 소유 skill을 붙여 도구 이름과 구분합니다.
- 아래 계층 skill은 위 계층 규칙 ID를 가리키지 않습니다.
  `typescript`가 `react/...`를 가리키면 typescript만 쓰는 쪽에서 끊깁니다.
  frontmatter와 본문 산문 둘 다 해당합니다.
  `validate`가 막습니다.
  계층은 `metadata.json.companions`가 정합니다.
  나를 companion으로 켜는 skill이 위 계층입니다.
  아래 계층에서 위 계층을 가리켜야 할 것 같으면 규칙 ID 대신 "프레임워크 규칙이 정합니다"처럼 skill 이름 없이 씁니다.
- `_`로 시작하는 파일은 생성물에서 빠집니다.
- 섹션은 파일명 prefix로 정해집니다.
  순서는 제목 순으로 자동 생성됩니다.

### 3.3 낱말 선택

기술 용어를 우리말로 옮길지는 취향이 아니라 검색성 문제입니다.
기준은 하나입니다.
**그 낱말로 찾을 사람이 있으면 밖에서도 통하는 말로 씁니다.**

1. MDN, React, TypeScript 한국어 문서에 역어가 있으면 그 역어 (`쌓임 맥락`, `단언`, `좁히기`)
2. 없으면 통용 외래어 (`스크린 리더`, `브레이크포인트`, `이징`, `헤더`)
3. 코드에 문자열로 있는 것은 그대로 (`z-index`, `@media`, `useMemo`)

저장소가 지어낸 말은 쓰지 않습니다.
밖 어디에도 없어서 그 낱말로는 규칙을 못 찾습니다.
`rule-discipline.ts`의 `bannedTerms`가 이미 걸러 낸 말을 막습니다.
새로 발견하면 거기에 추가합니다.

한 개념은 저장소 전체에서 한 이름으로 부릅니다.
같은 것을 `지역 변수`와 `지역 사용자 정의 속성`으로 나눠 부르면 규칙끼리 참조할 때 같은 것인지 확신할 수 없습니다.

라우터처럼 프로젝트마다 선택하는 라이브러리 개념은 본문에서 개념 낱말로 부릅니다.
라이브러리별 이름은 규칙 끝의 표나 `참고:` 줄에 둡니다.
예제가 쓰는 라이브러리는 예제 라벨이나 예제를 소개하는 한 문장에 적습니다.

백틱으로 감싼 식별자 뒤에는 발음에 맞는 조사를 붙입니다.
`-is-real` 뒤에는 `이`, `-select` 뒤에는 `가`를 씁니다.
각각 [리얼], [셀렉트]로 읽기 때문입니다.
같은 식별자가 파일마다 다른 조사를 달면 `validate`가 막습니다.
어느 쪽이 맞는지는 사람이 정합니다.

### 3.4 짧게 읽히는 규칙

첫 한두 문장에 결론과 이유를 씁니다.
나머지는 독자가 내려야 할 판단에 맞춰 배치합니다.

| 설명할 내용 | 형식 |
| --- | --- |
| 조건에 따른 선택, 허용과 금지, 역할 비교 | 2~3열 표 |
| 순서가 없는 주의 사항 | 짧은 목록 |
| 분기 순서, 폴더 구조, 소유 관계 | `Correct` 예제의 `text` 코드 블록 |
| 코드의 구체적인 차이 | 같은 입력을 쓰는 `Incorrect`, `Correct` 쌍 |

규칙 본문은 아래 순서로 놓습니다.
없는 항목은 건너뛰고 순서는 바꾸지 않습니다.

| 순서 | 항목 | 쓰는 법 |
| --- | --- | --- |
| 1 | 규범 | 첫 한두 문장. 무엇을 하는지와 이유. `Impact` 줄의 말을 되풀이하지 않음 |
| 2 | 구성 | 결과물에 들어가는 항목과 순서. 표 하나 |
| 3 | 판단 기준 | 조건에 따라 달라지는 처리. `mermaid` 흐름도가 있으면 이 항목 맨 위 |
| 4 | 주제별 절 | 구성과 판단 기준에 들지 않는 주제. 주제마다 하나 |
| 5 | 유의 사항 | 표에 넣기 어려운 주의 사항. 한 줄 한 사실의 짧은 목록 |
| 6 | 관련 규칙 | 다른 규칙이 정하는 것. 규칙 ID 한 줄씩 |

소제목은 본문에 위 항목이 셋 이상일 때만 `###`로 답니다.
규범 밑에 표 하나와 짧은 목록뿐인 규칙은 소제목 없이 씁니다.
한 줄짜리 항목에는 소제목을 달지 않고 이웃 항목에 합칩니다.
소제목은 3.5의 `소제목` 행대로 짧은 명사로 씁니다. 같은 항목은 skill 안에서 같은 이름을 씁니다.
같은 주제의 문장은 한곳에 모읍니다. 표 앞뒤에 흩어 두지 않습니다.
표 한 행에만 걸리는 규칙 ID는 그 행에 남깁니다. `관련 규칙`으로 옮기는 것은 문장으로 쓴 가리킴입니다.
`관련 규칙`은 읽을 곳을 알려 주는 목록입니다. 함께 적용하는 관계는 frontmatter의 `requiresSelected`, `reviewWith`가 정합니다.
규칙 본문의 `자리`, `것`처럼 가리키는 대상이 넓은 말은 `칸`, `절`, `항목`, `위치`, `내용`처럼 구체적인 말로 바꿉니다.

표에서는 한 행에 한 판단을 담고 조건과 행동을 다른 열에 씁니다.
코드 식별자를 나열할 때는 쉼표와 공백으로 구분해 긴 이름 사이에서도 줄이 바뀌게 합니다.
표의 내용을 아래 문단에서 다시 설명하지 않습니다.
예외가 특정 행에만 해당하면 그 행에 함께 적습니다.
서로 다른 개념은 같은 단어로 뭉뚱그리지 않습니다.
API 이름과 코드 식별자도 그대로 둡니다.

예제 앞 설명이 20~30줄을 넘으면 중복 문장과 표로 바꿀 부분을 먼저 찾습니다.
이는 줄 수 제한이 아니라 검토 기준입니다.
조건이나 예외를 지우거나 문장을 한 줄에 몰아넣어 줄이지 않습니다.
압축한 뒤에도 독립된 판단이 남으면 [4절](#4-배치-기준)에 따라 규칙을 분리합니다.

규칙 본문의 표는 `contracts/*.md`에도 남습니다.
`MEDIUM`은 첫 `Incorrect`, `Correct` 짝까지 실립니다.
`CRITICAL`, `HIGH`의 contract는 원문 링크만 담습니다.
따라서 텍스트 흐름도는 `Correct` 예제에 두고 판단 조건은 본문의 표나 문장에도 남깁니다.
표의 셀 안에서 `|`를 쓸 때는 `\|`로 이스케이프합니다.

### 3.5 문장 기준

규칙 문장은 ascada 보드의 한국어 작성 기준을 따릅니다.
원문은 보드 너겟 `글쓰기 › 보드 글 작성 기준`과 `글쓰기 › 한국어 문체 조사`에 있습니다.
보드에 들어올 수 있는 사람만 읽습니다.
이 저장소의 기준은 아래 표입니다.
노드 제목, 체크리스트, 결정, 커밋 제목처럼 보드 글에만 해당하는 기준은 가져오지 않습니다.
설계서처럼 규칙이 정하는 문서의 문체는 그 규칙을 따릅니다.
설계서의 설명 문단, 목록, 표 칸은 `blueprint/writing-write-only-what-tables-cannot-show`가 정합니다.

| 항목 | 기준 |
| --- | --- |
| 문장 꼴 | 주어와 서술어를 갖춘 서술식. 행위자가 문맥으로 분명하면 주어를 생략함 |
| 표 칸 | 명사형으로 끝낼 수 있음. 원문 기준에는 없고 이 저장소가 정한 예외 |
| 소제목 | `###` 소제목은 짧은 명사구. 같은 수준은 같은 꼴이고 구호나 풀어 쓴 문장은 쓰지 않음 |
| 한 문장 | 사실 하나. `-며`, `-서`, `-는데`로 사실 둘을 잇지 않고 문장을 나눔 |
| 행위자 | 행위자가 다른 두 일을 `-고`로 한 문장에 넣지 않음 |
| 순서 | 결론 먼저. 이유는 뒤 문장에 `~기 때문입니다`로 |
| 어순 | 언제와 근거, 누가, 긴 부사어, 무엇을, 짧은 부사어, 서술어 순서. 꾸미는 말은 꾸밈을 받는 말 바로 앞 |
| 잇는 말 | `와`, `과`. 규칙 파일은 `titleKo`에도 `및`을 쓰지 않음 |
| 번역투 | `~을 통해`, `~에 대해`, `~하는 것`, `~에 있어서`, 불필요한 피동을 고쳐 씀. 기준은 입으로 이렇게 말하겠는가 |
| 이중 피동 | `보여지다`가 아니라 `보이다` |
| 조사 `의` | 명사 사이의 `의`는 빼도 뜻이 같으면 뺌 |
| 사물 주어 | 문서나 결과를 주어로 세워 말하게 하지 않음. 도구와 프로그램은 주어가 될 수 있음 |
| 의인화 | 문서, 코드, 값에 생물의 동작이나 사람의 앎과 말을 쓰지 않음. `늙습니다`는 `달라집니다`, `아는`은 `의존하는` |
| 규칙 ID 주어 | 판단을 넘기는 `` `rule-id`가 정합니다 ``는 이 저장소의 관례라 씀 |
| 지시어 | 가리키는 대상이 바로 앞 문장에 있을 때만 |
| 이중 부정 | 긍정문으로 |
| 낱말 | `고르다` 대신 `선택하다`. `고름`이 몸의 고름으로 읽혀 어색하기 때문. 균등하다는 뜻의 `고르게`는 해당하지 않음 |
| 낱말 겹침 | `선택 값`, `선택자`, `선택 여부`와 한 문장에 겹치면 `정하다`, `뽑다`, `지정하다`를 씀 |
| 표기 | 줄표 `—`를 쓰지 않음. 빈 표 칸의 `—`는 예외. 가운뎃점은 2절의 나열 기준대로 쓰지 않음 |

셀 수 있는 항목은 `validate`가 막습니다.
가운뎃점, 줄표, `및`, 이중 피동, `-함.`, `-됨.`, `-음.`으로 맺는 문장, `고르다` 꼴입니다.
보는 자리는 규칙 파일의 `titleKo`, `impactDescription`, `appliesWhen`, 첫 예제 앞 본문, 예제 라벨입니다.
`_sections.md`, `SKILL.md`, 코드 글자 안은 보지 않습니다.
나머지는 검토할 때 소리 내어 읽어 보고 고칩니다.

---

## 4. 배치 기준

언어, 타입, 모듈 공통 규칙은 `typescript`, 스타일 공통 규칙은 `css`에 둡니다.
코드 주석의 규칙은 언어와 관계없이 `comment`에 둡니다.
서버의 모듈과 층, HTTP 경계, 업무 동작, 쿼리와 표, 조립과 로그 규칙은 `server`에 둡니다.
프레임워크나 ORM의 이름은 그 도구에만 있는 동작을 적을 때 씁니다.
테스트 범위, 기대값, 격리, mock, 기준값과 실행 결과 규칙은 `testing`에 둡니다.
Figma 파일의 구성과 읽기, 코드로 옮기는 규칙은 `figma`, Storybook 설정과 story 파일, design 링크 규칙은 `storybook`에 둡니다.
설계서의 근거 자료 분석, 질의와 결정, 문서 구성, 작성 형식, 구현 계획과 완료 기준, 인계 전 검증 규칙은 `blueprint`에 둡니다.
Vitest와 Playwright 전용 규칙도 해당 섹션에서 좁혀 읽습니다.
generic TypeScript 규칙은 `skill/typescript`가 정본입니다.
테스트 전용 예외도 그 규칙에서 정합니다.

특정 프레임워크 전용이면 그 skill의 local rule로 둡니다.

프로젝트 하나에만 해당하면 이 저장소가 아니라 그 프로젝트의 `AGENTS.md`로 보냅니다.
기존 프로젝트 경계를 공통 pack으로 끌어올리지 않습니다.

규칙을 분리할지는 길이보다 적용 조건과 판단의 독립성으로 정합니다.
서로 따로 적용되는 두 판단이면 나누고, 같은 조건에서 같은 판단을 반복하면 합칩니다.
이유와 예외, 그 판단을 설명하는 예제는 같은 규칙에 둡니다.
새 섹션은 기존 섹션으로 설명할 수 없는 규칙 묶음이 생겼을 때 추가합니다.

예제는 문법과 컨벤션뿐 아니라 실제 동작도 검토합니다.
전후 코드의 입력, 출력, 상태, 공개 계약을 비교하고 규칙이 요구하는 변화만 남깁니다.
타입을 바꾸면 optional 속성, `undefined`, readonly, 호출 시그니처를,
UI를 바꾸면 이벤트, 키보드 조작, 렌더링 조건을 함께 확인합니다.
라이브러리나 플랫폼의 동작을 설명할 때는 공식 문서를 확인하고 필요한 버전, 전제 조건을 적습니다.

---

## 5. 명령

```bash
npm install            # 최초 1회

npm run validate       # 정본 검사. 한 skill만: -- --skill=react
npm run build          # RULES_INDEX, contracts, 두 층 skill의 SKILL.md 생성
npm run check          # validate, 생성물 신선도, 흐름도 폭, typecheck, lint, test
```

`npm install`이 `.githooks`를 git 훅 경로로 등록합니다.
커밋 전에 `check:generated`가 돌아 생성물이 정본과 어긋나면 커밋이 막힙니다.

`skill/<name>` 안에서 작업하면 `npm --prefix ../..`로 바꿉니다.
자세한 script 설명은 [docs/tooling.md](./docs/tooling.md).

---

## 6. 함께 갱신할 문서

| 변경 | 갱신 대상 |
| --- | --- |
| skill 추가, 제거 | [README.md](./README.md)의 skill 표, [AGENTS.md](./AGENTS.md)의 목록, 이 문서 1절의 skill 수, [docs/usage.md](./docs/usage.md)의 적용 예시와 함께 읽는 스킬, [docs/tooling.md](./docs/tooling.md)의 로딩 표, `package.json`의 설명 |
| 로딩, companion 계약 변경 | [AGENTS.md](./AGENTS.md) 2절, [docs/usage.md](./docs/usage.md), [docs/tooling.md](./docs/tooling.md)의 로딩 표 |
| 문서 인벤토리, 명령 변경 | [docs/tooling.md](./docs/tooling.md) |
| `skill/blueprint/sample/` 설계서 추가, 이동 | `test/sample.test.ts`의 `designFiles`. 설계서가 바뀌면 같은 테스트가 `check.ts`를 돌립니다 |
| `skill/typescript/check.ts`의 검사 추가, 변경 | typescript 03-01의 기준 표, 03-03의 후보, 07-01의 검사 설명, `test/typescript-check.test.ts` |
| `skill/comment/check.ts`의 검사 추가, 변경 | comment 09-01의 검사 표와 그 검사가 보는 규칙, `test/comment-check.test.ts` |
| `CRITICAL` 규칙의 판정 조건 변경 | `hooks/check-critical-rules.sh`와 [docs/tooling.md](./docs/tooling.md)의 훅 표 |

이 저장소에서 AI 에이전트로 작업할 때의 규칙은 [AGENTS.md](./AGENTS.md).
