---
name: Tooling
label: validate, build, check 도구와 생성물 계약
group: Development
order: 10
---

`skill/*` 아래 structured convention skill을 build, validate, test하는 저장소 루트 `package.json`의 TypeScript 도구입니다.
라이브러리는 `src/`, 명령 진입점은 `script/`, 테스트는 `test/`입니다.

## Artifact Model

| Artifact | Role |
| --- | --- |
| `rules/_sections.md`, `rules/_template.md`, `rules/*.md`, `examples/<rule-id>/*` | Editable rule source of truth. Rules load example files through `<<<` lines. |
| `metadata.json` | Editable build and companion activation contract. |
| `SKILL.md` | Editable activation/load router. |
| `RULES_INDEX.md` | Generated compact index. |
| `contracts/*.md` | Generated selected-rule contract; never edit directly. |
| `routing-evals.json` | Editable test oracle; never runtime context. |
| `sample/` | Editable finished example, `blueprint` only. Outside the load path; the site build copies it. |
| `check.mjs` | Editable checker, outside the load path. `blueprint` checks design documents on Node with no dependencies; `comment` checks and aligns comment boxes and `typescript` checks the shape of `if` and its blank lines and lists local functions to review with `--notice`, both with `oxc-parser`. |

모든 skill이 `RULES_INDEX.md`와 `contracts/*.md`를 생성합니다.
사람이 읽는 전체 보기는 이 사이트입니다.

rule frontmatter의 `reviewWith`는 조건부 재평가, `requiresSelected`는 source가 final Selected일 때 target도 반드시 Selected인 전이, `requiredOnCompletion: true`는 활성 skill의 완료 gate입니다.
compact index에는 `completionGate` marker와 `reviewWith`만 렌더합니다.
필수 target 목록은 selected/unknown contract에서만 로드해 초기 token 비용을 제한합니다.
Unknown을 먼저 해소합니다.
N/A contract의 필수 target은 전이하지 않습니다.

`metadata.json.companions`는 companion 관계를 선언합니다.
`required`는 owner와 항상 활성화합니다.
`conditional`은 non-empty `appliesWhen`이 실제 변경 surface와 맞을 때만 활성화합니다.

공통 rule은 companion skill이 소유합니다.
framework/project 전용 규칙은 local overlay에 남깁니다.
build 결과를 직접 편집해 overlay를 우회하지 않습니다.

## Document site

스킬 연결과 프로젝트 적용 방법은 [Usage](usage.md)에서 확인합니다.

Node.js 22.12.0 이상에서 for-humanity `0.33.0`을 사용합니다.
버전은 `package.json`과 `package-lock.json`에 고정합니다.
`for-humanity.config.ts`는 패키지의 `SiteConfig` 타입을 사용합니다.
저장소의 타입 검사와 린트에도 포함합니다.

`npm run dev`는 Vite 개발 서버와 Hono 문서 앱을 포트 4322에서 실행합니다.
`npm run content:build`는 정적 결과를 `content/dist`에 생성합니다.
`npm run content:preview`는 그 결과를 확인하는 로컬 미리보기입니다.
설정 변경은 개발 서버 재시작이 필요합니다.

명령은 프로젝트 루트에서 실행합니다.
설정 파일은 루트 `for-humanity.config.ts`, 홈은 `content/README.md`, 공개 문서는 `content/public/`에 둡니다.
홈의 정본은 루트 `README.md`입니다.
`skill/blueprint/sample/`은 사이트 빌드가 `blueprint/sample/`로 복사합니다. 문서에는 `group`, `parent`, `order`를 더하고 그림은 파일째 복사하며 `.yaml`, `.json`은 같은 자리에 원문을 코드 블록으로 싣는 스니펫 문서를 하나 더 냅니다.
`npm run sync:readme`가 본문은 유지하고 링크와 이미지 경로만 변환해 사이트 홈을 생성합니다.
`content/README.md`는 직접 편집하지 않습니다.
`dev`와 `content:build`에서도 동기화하기 때문입니다.
홈은 영어, 규칙과 상세 문서는 한국어로 유지합니다.
배포 HTML에서 홈의 언어만 `en`으로 지정합니다.
나머지는 사이트 설정의 `ko`를 사용합니다.
규칙 페이지와 예제 복사본은 `content/public/convention/`에 생성합니다.
로딩 설계 연구 둘과 도구 설명은 `content/public/`에 둡니다.
측정 기록, 감사 원장, 프로젝트에서 나온 설계 노트는 `content/private/research/`에 둡니다.
`dev`에서는 함께 읽고 `build`와 `preview`에서는 제외합니다.
저장소에는 남습니다.

문서 페이지의 검색 설명은 각 frontmatter의 `label`입니다.
사이트 언어는 설정의 `lang: "ko"`로 지정합니다.

CLI 사용법은 `npx for-humanity --help`, 설치 버전은 `npx for-humanity --version`으로 확인합니다.
빌드 결과와 문서 경고는 Consola로 표시합니다.
Mermaid는 필요한 페이지에서 자체 호스팅 모듈을 불러옵니다.

사이트의 SVG 렌더링은 Mermaid 12가 담당합니다.
`check:diagrams`는 beautiful-mermaid의 문자 격자로 규칙 도식의 작성 폭과 라벨을 검사합니다.

## Scripts

| Script | Does |
| --- | --- |
| `npm run validate` | source, metadata, companion closure, index 입력, routing eval manifest, 규칙 문체를 검사합니다. `-- --skill=<name>`으로 하나만 봅니다. |
| `npm run build` | 모든 buildable skill의 `RULES_INDEX.md`, `contracts/*.md`를 다시 쓰고 `content/public/convention/`에 [for-humanity](https://github.com/nomeehej/for-humanity) Markdown을 생성합니다. 이 폴더는 커밋하지 않습니다. |
| `npm run sync:readme` | 루트 `README.md`에서 사이트 홈 `content/README.md`를 생성합니다. 문서 링크와 이미지 경로만 사이트 기준으로 변환합니다. |
| `npm run sync:favicon` | `content/asset/favicon.svg`를 설치된 for-humanity의 내장 파비콘에 복사합니다. 0.17.0의 설정 항목 미지원을 보완합니다. `dev`와 `content:build`에서 자동 실행합니다. |
| `npm run check` | `validate`, `check:generated`, `check:diagrams`, `typecheck`, `lint`, `lint:examples`, `typecheck:examples`, `test`를 차례로 실행합니다. 커밋 전 한 번에 돌리는 명령입니다. |
| `npm run check:generated` | 파일을 수정하지 않고 `RULES_INDEX.md`, `contracts/*.md`가 renderer 결과와 byte 단위로 같은지, missing, stale, orphan, symlink와 companion closure를 확인합니다. |
| `npm run check:diagrams` | 규칙의 `mermaid` 흐름도가 격자 폭 125칸 안에 그려지는지 봅니다. |
| `npm run dev` | `build`, `sync:readme`, `sync:favicon` 후 for-humanity 개발 서버를 띄웁니다. 포트는 `for-humanity.config.ts`의 `port`입니다. |
| `npm run content:build` | 규칙, 홈, 파비콘을 준비해 `content/dist`에 정적 사이트를 만듭니다. 파비콘 URL에 내용 해시를 붙여 배포 후 캐시를 갱신합니다. 홈의 언어도 지정합니다. |
| `npm run content:preview` | `content/dist`의 공개 사이트를 포트 4322에서 미리 봅니다. 빌드 결과가 필요합니다. |
| `npm run test` | 라우터와 생성물 계약, 매니페스트 검증기, build, validate fixture, 규칙 문체, `Correct` 예제와 저장소 코드의 `if` 형식, 빈 줄, 주석의 상자, 문서와 주석의 합쇼체, 사이트 생성 테스트를 실행합니다. 규칙 산문은 핀하지 않습니다. |
| `npm run lint`, `npm run lint:fix` | 도구 소스의 Biome 검사와 자동 수정입니다. |
| `npm run lint:examples` | `Correct` 예제 파일을 규칙이 보여 주는 설정 그대로 검사합니다. `skill/examples.biome.json`은 typescript 07-01의 예제 파일을 `extends`와 `plugins`로, react 13-01의 이펙트 이름 플러그인을 `plugins`로 읽고 예제에 필요한 예외(미사용 변수, 가져오기, 매개변수, 재선언, 훅 위치)만 더합니다. `skill/stylelint.config.mjs`는 css 09-01의 예제 파일을 `extends`로 읽고 예제에만 필요한 예외를 더합니다. `Incorrect` 예제는 `skill/incorrect.biome.json`, `skill/incorrect.stylelint.config.mjs`로 규칙 없이 문법만 검사합니다. 일부러 어기는 예제이기 때문입니다. |
| `npm run typecheck` | `tsc --noEmit`입니다. |
| `npm run typecheck:examples` | `Correct` 예제 파일을 `skill/examples.tsconfig.json`으로 타입 검사합니다. 예제가 import 없이 쓰는 이름은 `skill/examples.d.ts`가 선언합니다. 실제 스택에 없는 API를 쓰면 실패합니다. React, es-toolkit, nuqs, react-router, TanStack Query, MUI, dayjs, clsx는 설치된 패키지의 타입을 그대로 가리키기 때문입니다. `skill/examples.d.ts`가 예제의 스키마입니다. 예제 세계관(작은 상점 관리자 콘솔)의 도메인, 컴포넌트와 프롭, 생성된 쿼리 훅, `@/` 모듈도 같은 파일이 실제 타입으로 선언하기 때문입니다. 규칙마다 같은 컴포넌트가 다른 프롭을 받거나 응답 모양이 어긋나면 이 검사에서 잡힙니다. 새 이름을 쓰면 tsc가 `Cannot find name`이나 `Cannot find module`로 알려 줍니다. 그 이름은 같은 종류의 선언 곁에 더합니다. |

커밋 전에 `check:generated`가 돕니다.
`npm install`이 `prepare`로 `.githooks`를 git 훅 경로로 등록하기 때문입니다.
생성물이 정본과 어긋나면 커밋이 막힙니다.
`build` 뒤의 `check:generated`는 generated file을 다시 쓰는 단계가 아니라 stale 여부를 검증하는 단계입니다.
CI에서는 build로 dirty output을 숨기지 말고 `check`를 gate로 둡니다.

## Buildable Loading Topology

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

skill은 `SKILL.md` → activated `RULES_INDEX.md` 전체 scan과 completion gate → Selected/Unknown `contracts/*.md` → CRITICAL 또는 판정 근거가 필요한 `rules/*.md` full expansion → Unknown 해소 → final Selected의 `requiresSelected` closure 순서로 소비합니다.
형태를 정하는 규칙은 원문의 `Correct` 예제도 읽습니다.
새 selection이나 companion이 생기면 고정점까지 반복합니다.
현재 제공하는 skill은 위 표의 아홉 가지입니다.

Comment는 Coding에 배치합니다.
상자를 두는 위치와 모양, 태그, 부연 표기, 문장, 적지 않는 내용, CSS와 테스트 파일의 주석을 다룹니다.
`skill/comment/check.mjs`가 상자의 위치와 모양을 검사하고 `--fix`로 열을 맞춥니다.

Server는 Coding에 배치합니다.
모듈과 층의 자리, 층 사이의 가져오기, HTTP 경계, 업무 동작과 트랜잭션, 쿼리와 표, 앱 조립과 로그, 층을 검사하는 린트를 다룹니다.
예제는 Hono, Drizzle, PostgreSQL로 적습니다.
제품의 표와 상태 이름, 잠그는 순서의 예외는 소비 프로젝트에 남깁니다.

Testing은 Coding에 배치합니다.
테스트 층과 실행 환경, 층마다 남기는 사례, 기존 사례의 판정과 증거, 선별 목적, 제목과 단계 표기, 데이터와 격리, 부품 테스트의 단언과 접근성을 다룹니다.
층마다의 러너는 기본값만 두고 프로젝트 계약이 정합니다.
Kubb 등의 생성 계약에서 소유 mock과 handler를 조립하고 브라우저와 Node가 공유하는 작성 흐름을 포함합니다.
Vitest, Playwright, 기준값과 실행 결과도 같은 규칙 체계로 읽습니다.
React 렌더, 실제 스타일, 서버 코드의 변경만 해당 companion을 활성화합니다.
locator나 CSS 단언만으로는 활성화하지 않습니다.
테스트 추가 정책, IA 번호, 케이스 ID, 결과서 형식은 소비 프로젝트에 남깁니다.

Figma와 Storybook은 Tool에 배치합니다.
Figma는 라이브러리 파일의 페이지, 레이어, 속성, 변수, 노트, 배포와 Figma 쓰기를 다루고, 이어서 디자인을 읽어 구현하는 순서를 다룹니다.
Storybook은 Storybook을 쓰는 프로젝트에만 적용하며 설정, 부품마다 story 파일 하나, Figma 속성 값을 따른 story 이름, design 링크, 문서와 검증을 다룹니다.
story를 Vitest addon으로 실행하는 방법도 Storybook의 test 절이 정합니다.
단언과 접근성에 공통인 기준은 Testing의 component 절이 정합니다.

Blueprint는 Tool에 배치합니다.
화면을 구현하기 전에 쓰는 설계 문서의 근거 자료 분석, 질의와 결정, 문서 구성, 작성 형식, 구현 계획과 완료 기준, 인계 전 검증을 다룹니다.
설계서는 GitHub Flavored Markdown 파일입니다.
프로젝트에 `project.md` 하나, 화면마다 `<화면>.md` 하나를 씁니다.
템플릿은 `.markdown` 예제로 싣습니다. 사이트가 `.md` 파일을 모두 문서로 읽기 때문입니다.
`skill/blueprint/check.mjs`가 설계서 폴더의 링크, 제목과 `목차`, 표, 질의 카드를 검사합니다.
Figma를 근거 자료로 읽을 때만 `figma`를, 설계 문서에서 테스트 케이스를 뽑을 때만 `testing`을 활성화합니다.

Hono, Zod OpenAPI Hono, Drizzle은 서버 예제의 실제 API 타입 검사를 위한 개발 의존성입니다.
Vitest, Playwright, MSW, Testing Library, axe-core는 테스트 예제의 실제 API 타입 검사를 위한 개발 의존성입니다.
`skill/typescript/check.mjs`가 `if`의 형식과 빈 줄을 검사합니다.
`--notice`를 붙이면 합치거나 옮길 지역 함수의 후보도 표시하며, 종료 코드는 바뀌지 않습니다.
사용하는 프로젝트는 프로젝트 루트에서 `node <스킬 폴더>/check.mjs src`로 실행합니다. `comment`의 검사도 같습니다.
`oxc-parser`는 두 검사가 코드를 읽는 개발 의존성입니다.
이 저장소 도구의 회귀 테스트는 기존 `node:test`와 `tsx` 명령으로 실행합니다.

`routing-evals.json`과 회귀 테스트는 예상 선택 목록, 필수 규칙 관계, 전체 규칙의 적용 사례 유무를 검사합니다.
이 검사를 통과해도 실제 에이전트의 선택 정확도를 인증하지는 않습니다.
적용 조건을 바꿀 때는 비적용 사례도 검토합니다.
행동 평가를 했다면 사용한 모델, 입력, 결과를 별도로 기록합니다.

## CRITICAL Stop hook

`CRITICAL` 규칙은 작업 마무리에 결과 코드와 다시 대조합니다.
`hooks/check-critical-rules.sh`는 HEAD 대비 추가된 줄과 새 파일에서 기계로 검사할 수 있는 `CRITICAL` 여덟 항목과 `MEDIUM` 이름 규칙 하나, 모두 아홉 항목을 확인합니다.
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

## GitHub Pages

사이트 로고와 탭 아이콘은 `content/asset/favicon.svg`를 함께 사용합니다.
회색 픽셀 얼굴에 검은 눈과 웃는 입만 남겼습니다.
`for-humanity.config.ts`의 `cursorFace: true`로 데스크톱 커서 얼굴도 같은 아이콘을 사용합니다.
파비콘 준비는 설치 패키지의 자원 파일만 교체합니다.
`npm ci`로 초기화되면 다음 `dev`나 `content:build`에서 다시 적용합니다.

404 화면은 `content/asset/status.svg`의 회색 픽셀 얼굴과 슬픈 입을 사용합니다.
`for-humanity.config.ts`의 `statusImage: "asset/status.svg"`로 지정합니다.
`content:build`가 GitHub Pages용 `content/dist/404.html`을 생성합니다.
없는 문서에서도 사이트 루트 기준으로 그림과 스타일을 불러오고 홈 복귀 링크를 제공합니다.
오류 화면은 검색 색인에서 제외합니다.

공개 주소는 [agent-conventions.nomeehej.dev](https://agent-conventions.nomeehej.dev/)입니다.
커스텀 도메인은 저장소의 Pages 설정에 등록합니다.
`CNAME` 파일은 쓰지 않습니다.
Actions 배포이기 때문입니다.
DNS는 `agent-conventions` 호스트의 CNAME 레코드로 `nomeehej.github.io`를 가리킵니다.
`for-humanity.config.ts`의 `url`은 이 도메인입니다.
`basePath`는 적지 않습니다.
기본값이 `/`이기 때문입니다.
개발과 미리보기 주소는 `http://localhost:4322/`입니다.

GitHub 저장소의 Pages 소스는 `GitHub Actions`로 설정합니다.
`main`에 push하거나 `Documentation` 워크플로를 직접 실행하면 `.github/workflows/docs.yml`이 의존성을 설치하고 `npm run content:build`로 생성한 `content/dist` 전체를 배포합니다.
정적 출력은 Git에 커밋하지 않습니다.
