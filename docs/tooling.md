# Tooling

validate, build, check 도구

`skill/*` 아래 convention skill을 build, validate, test하는 저장소 루트 `package.json`의 TypeScript 도구입니다.
라이브러리는 `src/`, 명령 진입점은 `script/`, 테스트는 `test/`입니다.

## Artifact Model

파일의 역할과 생성물은 [CONTRIBUTING.md](../CONTRIBUTING.md) 1절에 정리했습니다.

## Documents

스킬 연결과 프로젝트 적용 방법은 [Usage](usage.md)에서 확인합니다.
스킬 변경이 규칙 위반과 토큰에 주는 영향은 [Trial](trial.md)의 명령으로 잽니다.
조사, 측정 기록, 감사 원장, 설계 노트는 `docs/research/`에 둡니다.

## Scripts

| Script | Does |
| --- | --- |
| `npm run validate` | 규칙의 층, 요지, 번호, 참조, 문체와 companion, `SKILL.md`의 크기를 검사합니다. `-- --skill=<name>`으로 하나만 봅니다. |
| `npm run build` | 모든 skill의 `SKILL.md` 규칙 목록을 다시 씁니다. |
| `npm run check` | `validate`, `check:generated`, `check:diagrams`, `typecheck`, `lint`, `lint:examples`, `typecheck:examples`, `test`를 차례로 실행합니다. 커밋 전 한 번에 돌리는 명령입니다. |
| `npm run check:generated` | 파일을 수정하지 않고 `SKILL.md`의 규칙 목록이 build 결과와 같은지 companion까지 확인합니다. 심볼릭 링크인 `SKILL.md`는 거부합니다. |
| `npm run check:diagrams` | 규칙의 `mermaid` 흐름도가 격자 폭 125칸 안에 그려지는지와 라벨을 beautiful-mermaid의 문자 격자로 봅니다. |
| `npm run test` | `SKILL.md`의 목록과 크기, build, validate의 fixture, 규칙 문체, `Correct` 예제와 저장소 코드의 `if` 형식, 빈 줄, 주석의 상자, 문서와 주석의 합쇼체 테스트를 실행합니다. 규칙 산문은 핀하지 않습니다. |
| `npm run lint`, `npm run lint:fix` | 도구 소스의 Biome 검사와 자동 수정입니다. |
| `npm run lint:examples` | `Correct` 예제 파일을 규칙이 보여 주는 설정 그대로 검사합니다. `skill/examples.biome.json`은 typescript 07-01의 예제 파일을 `extends`와 `plugins`로, react 13-01의 이펙트 이름 플러그인을 `plugins`로 읽고 예제에 필요한 예외(미사용 변수, 가져오기, 매개변수, 재선언, 훅 위치)만 더합니다. `skill/stylelint.config.ts`는 css 09-01의 예제 파일을 `extends`로 읽고 예제에만 필요한 예외를 더합니다. Stylelint CLI는 TypeScript 7로 `.ts` 설정을 읽지 못하므로 `script/check-examples.ts`가 설정을 Node API에 전달합니다. `Incorrect` 예제는 `skill/incorrect.biome.json`, `skill/incorrect.stylelint.config.ts`로 규칙 없이 문법만 검사합니다. 일부러 어기는 예제이기 때문입니다. |
| `npm run typecheck` | `tsc --noEmit`입니다. |
| `npm run trial` | 과제를 판마다 에이전트에게 맡기고 바꾼 줄의 위반과 토큰을 셉니다. 토큰을 쓰므로 `check`에는 없습니다. [Trial](trial.md)을 봅니다. |
| `npm run typecheck:examples` | `Correct` 예제 파일을 `skill/examples.tsconfig.json`으로 타입 검사합니다. 예제가 import 없이 쓰는 이름은 `skill/examples.d.ts`가 선언합니다. 실제 스택에 없는 API를 쓰면 실패합니다. React, es-toolkit, nuqs, react-router, TanStack Query, MUI, dayjs, clsx는 설치된 패키지의 타입을 그대로 가리키기 때문입니다. `skill/examples.d.ts`가 예제의 스키마입니다. 예제 세계관(작은 상점 관리자 콘솔)의 도메인, 컴포넌트와 프롭, 생성된 쿼리 훅, `@/` 모듈도 같은 파일이 실제 타입으로 선언하기 때문입니다. 규칙마다 같은 컴포넌트가 다른 프롭을 받거나 응답 모양이 어긋나면 이 검사에서 잡힙니다. 새 이름을 쓰면 tsc가 `Cannot find name`이나 `Cannot find module`로 알려 줍니다. 그 이름은 같은 종류의 선언 곁에 더합니다. |

커밋 전에 `check:generated`가 돕니다.
`npm install`이 `prepare`로 `.githooks`를 git 훅 경로로 등록하기 때문입니다.
생성물이 정본과 어긋나면 커밋이 막힙니다.
`build` 뒤의 `check:generated`는 generated file을 다시 쓰는 단계가 아니라 stale 여부를 검증하는 단계입니다.
CI에서는 build로 dirty output을 숨기지 말고 `check`를 gate로 둡니다.

## Loading Topology

| Skill | Companion contract |
| --- | --- |
| `react` | required `typescript`; conditional `css` |
| `css` | required `comment`; conditional `typescript` |
| `typescript` | required `comment` |
| `comment` | none |
| `figma` | conditional `react`, `css`, `storybook` |
| `storybook` | required `typescript`; conditional `react`, `css`, `testing` |
| `server` | required `typescript` |
| `testing` | required `typescript`; conditional `react`, `css`, `server` |
| `blueprint` | conditional `figma`, `testing` |

새 companion이 걸리면 그 `SKILL.md`도 읽습니다.
현재 제공하는 skill은 위 표의 아홉 가지입니다.

Comment는 상자를 두는 위치와 모양, 태그, 부연 표기, 문장, 적지 않는 내용, CSS와 테스트 파일의 주석을 다룹니다.
`skill/comment/check.ts`가 상자의 위치와 모양을 검사하고 `--fix`로 열을 맞춥니다.

Server는 모듈과 층의 자리, 층 사이의 가져오기, HTTP 경계, 업무 동작과 트랜잭션, 쿼리와 표, 앱 조립과 로그, 층을 검사하는 린트를 다룹니다.
예제는 Hono, Drizzle, PostgreSQL로 적습니다.
제품의 표와 상태 이름, 잠그는 순서의 예외는 소비 프로젝트에 남깁니다.

Testing은 테스트 층과 실행 환경, 층마다 남기는 사례, 기존 사례의 판정과 증거, 선별 목적, 제목과 단계 표기, 데이터와 격리, 부품 테스트의 단언과 접근성을 다룹니다.
층마다의 러너는 기본값만 두고 프로젝트 계약이 정합니다.
Kubb 등의 생성 계약에서 소유 mock과 handler를 조립하고 브라우저와 Node가 공유하는 작성 흐름을 포함합니다.
Vitest, Playwright, 기준값과 실행 결과도 같은 규칙 체계로 읽습니다.
React 렌더, 실제 스타일, 서버 코드의 변경만 해당 companion을 활성화합니다.
locator나 CSS 단언만으로는 활성화하지 않습니다.
테스트 추가 정책, IA 번호, 케이스 ID, 결과서 형식은 소비 프로젝트에 남깁니다.

Figma는 라이브러리 파일의 페이지, 레이어, 속성, 변수, 노트, 배포와 Figma 쓰기를 다루고, 이어서 디자인을 읽어 구현하는 순서를 다룹니다.
Storybook은 Storybook을 쓰는 프로젝트에만 적용하며 설정, 부품마다 story 파일 하나, Figma 속성 값을 따른 story 이름, design 링크, 문서와 검증을 다룹니다.
story를 Vitest addon으로 실행하는 방법도 Storybook의 test 절이 정합니다.
단언과 접근성에 공통인 기준은 Testing의 component 절이 정합니다.

Blueprint는 화면을 구현하기 전에 쓰는 설계 문서의 근거 자료 분석, 질의와 결정, 문서 구성, 작성 형식, 구현 계획과 완료 기준, 인계 전 검증을 다룹니다.
설계서는 GitHub Flavored Markdown 파일입니다.
프로젝트에 `project.md` 하나, 화면마다 `<화면>.md` 하나를 씁니다.
템플릿은 규칙 파일의 `markdown` 코드 블록에 있습니다.
`skill/blueprint/check.ts`가 설계서 폴더의 링크, 제목과 `목차`, 표, 질의 카드를 검사합니다.
Figma를 근거 자료로 읽을 때만 `figma`를, 설계 문서에서 테스트 케이스를 뽑을 때만 `testing`을 활성화합니다.

Hono, Zod OpenAPI Hono, Drizzle은 서버 예제의 실제 API 타입 검사를 위한 개발 의존성입니다.
Vitest, Playwright, MSW, Testing Library, axe-core는 테스트 예제의 실제 API 타입 검사를 위한 개발 의존성입니다.
`skill/typescript/check.ts`가 `if`의 형식과 빈 줄을 검사합니다.
`--notice`를 붙이면 합치거나 옮길 지역 함수의 후보도 표시하며, 종료 코드는 바뀌지 않습니다.
사용하는 프로젝트는 `node <스킬 폴더>/check.ts src`로 실행합니다. `comment`의 검사도 같습니다.
`biome.json`과 경로의 판정은 작업 폴더가 아니라 검사하는 파일의 프로젝트를 기준으로 하므로, 프로젝트 안의 어느 폴더에서 실행해도 결과가 같습니다.
검사는 `.ts` 파일이라 Node 22.18.0 이상에서 실행합니다.
머리말에 생성 안내가 있는 파일과 `__generated__`, `__kubb`, `.gen`, `generated` 폴더의 파일은 `comment`, `typescript`의 검사와 `--rule`의 검사에서 빠집니다.
`--rule 3.8,4.3`은 그 번호의 규칙 검사를 더합니다.
`--all`은 실행한 스킬과 같은 폴더에 있는 스킬의 검사를 번호 없이, 번호와 함께 모두 실행합니다.
`check-kit/all.ts`를 직접 실행해도 같습니다.
파일마다 그 파일을 소유한 스킬의 검사만 돌며, 기준은 `skill/check-kit/owner.ts`의 상자에 있습니다.
같은 방법으로 고치는 위반은 방법을 한 번 적고 파일마다 줄 번호를 잇습니다.
`oxc-parser`는 두 검사가 코드를 읽는 개발 의존성입니다.
이 저장소 도구의 회귀 테스트는 기존 `node:test`와 `tsx` 명령으로 실행합니다.

이 검사를 통과해도 에이전트가 규칙을 지키는지는 확인하지 않습니다.
행동 평가를 했다면 사용한 모델, 입력, 결과를 별도로 기록합니다.

## Stop hook

`hooks/check-critical-rules.sh`는 작업 마무리에 HEAD 대비 추가된 줄과 새 파일을 아홉 항목으로 확인합니다.
위반이 있으면 목록을 반환하고 마무리를 한 번 막습니다.

| 항목 | 규칙 |
| --- | --- |
| 리터럴 폴백 | TypeScript 05-01 |
| `../`와 같은 폴더 심볼 가져오기 | TypeScript 02-05 |
| 레이어 역방향 가져오기 | React 01-04 |
| 서버의 층을 거스르는 가져오기 | Server 02-02 |
| `access` 없이 만든 HTTP 계약 | Server 03-05 |
| service 밖에서 여는 트랜잭션 | Server 04-03 |
| 역할 낱말 하나인 새 컴포넌트 파일 이름 (`header.tsx`) | React 01-02 |
| 한 블록 이름을 두 파일 이상이 씀 (트리 전체 검사, 추적하지 않는 새 CSS 파일 포함) | CSS 02-01 |
| `블록__동작` 형식이 아닌 `@keyframes` | CSS 07-02 |

사용할 프로젝트의 `.claude/settings.local.json`에 Stop 훅을 추가합니다.

```json
{
  "hooks": {
    "Stop": [{"hooks": [{"type": "command", "command": "bash <이 저장소를 받은 경로>/hooks/check-critical-rules.sh", "timeout": 30}]}]
  }
}
```

`settings.local.json`에는 절대경로를 사용할 수 있습니다.
기계마다 다른 파일이기 때문입니다.
응답 필드 이름 변경처럼 문자열 검사로 판단할 수 없는 규칙은 에이전트가 직접 대조합니다.
