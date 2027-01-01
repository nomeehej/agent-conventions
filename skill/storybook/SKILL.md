---
name: convention-storybook
description: Use when a project uses Storybook and the work is writing, renaming, or reviewing Storybook stories (`*.stories.tsx`), editing `.storybook/` configuration or story context CSS, linking stories to Figma nodes, configuring the Vitest `storybook` project, or building Storybook and running story tests.
metadata:
  author: agent-conventions
  version: "1.0.0"
---

# Storybook Convention

## 범위와 용어

- Storybook을 쓰는 프로젝트에만 적용합니다.
- 범위에 드는 것: `src/component/**/*.stories.tsx`, `.storybook/`의 설정과 story 문맥 CSS, design 링크와 story id, 노드 id 표,
  `tags`, `parameters.a11y`, Vitest의 `storybook` project, `storybook build`와 story 테스트의 실행, 결과 보고.
- 범위에 들지 않는 것: 화면 전체 story(integration과 앱 mock 모드가 맡습니다), story를 고치지 않는 부품 코드 변경(프롭, 속성 값을
  더하면 범위에 듭니다). 적용되지 않는 규칙으로 범위를 넓히지 않습니다.

## 함께 여는 스킬

`convention-typescript`는 항상 함께 엽니다.
story가 렌더하는 JSX(데코레이터, `render`, preview)를 바꾸면 React, story 문맥 CSS나 클래스 계약을 바꾸면 CSS,
`play` 단언, 접근성 설정, `tags`의 `!test`, `storybook` project를 바꾸면 Testing 컨벤션 스킬을 함께 엽니다.
작업 중 범위가 바뀌거나 Figma publish로 노드, 속성 이름이 바뀌면 다시 판정합니다.

## 마무리 확인

7.1은 항상 적용하고, 해당하는 항목이 예인지 확인합니다.

- 2.3: export 이름이 Figma 속성 값이나 `examples` 칸 이름이고, 값이 없을 때만 예외를 썼습니까?
- 3.1: meta를 `satisfies`로 쓰고 story `args`에는 바꾼 값만 두었습니까?
- 3.2: 네트워크 mock 없이 `args`, `beforeEach`, `play` 차례로 상태를 만들었습니까?
- 4.1: story마다 같은 상태의 노드 링크를 두었습니까?
- 4.2: design 링크를 손으로 고치지 않고 표와 도구로 썼습니까?
- 6.2: `play`가 만든 상태를 같은 `play`에서 단언했습니까?
- 6.3: 접근성 검사를 끄지 않았습니까?

위반은 file/line과 수정안으로 보고합니다.
개발 서버에서 story가 보이는 것과 lint, typecheck 통과는 컨벤션을 지켰다는 근거가 아닙니다.
전체 검토를 요청받으면 `rules/*.md`를 번호 순서로 읽습니다.

<!-- rules:start -->

## 판단하는 규칙

규칙의 원문은 `rules/NN-MM-*.md`입니다. 1.2는 `rules/01-02-*.md`입니다.
다른 문서가 규칙 ID로 가리키면 `rules/*-<ID>.md`입니다.
`원문:`의 상황이면 그 파일을 예제까지 읽고 고칩니다.

**1.1** `stories`는 `../src/component/**/*.stories.tsx` 하나만 두고 CLI가 만든 예제 story, MDX, 쓰지 않는 addon을 지웁니다.
addon은 `addon-designs`, `addon-vitest`, `addon-a11y` 셋이고 `core.disableTelemetry`는 `true`입니다.
패키지는 모두 `^` 없이 고정하되 `storybook`, `@storybook/react-vite`, 공식 addon은 같은 버전,
CLI가 적은 `playwright: "latest"`는 `@playwright/test`와 같은 버전입니다.

**1.2** preview 데코레이터 하나가 앱의 `AppProviders`로 모든 story를 감싸고 앱 진입점의 전역 CSS, 글꼴을 가져오며,
story와 meta는 provider를 다시 감싸지 않습니다.
`parameters.layout`은 `centered`이고 부모 폭을 채우는 부품은 `padded`, 창 가장자리에 붙는 부품(모달, 옆 패널,
상단 바)은 `fullscreen`입니다.
원문: 앱 provider에 라우터, query client, 오류 경계가 있거나 story용 provider를 만들 때

**1.3** Storybook 전용 vite 설정(`viteConfigPath`)에는 렌더에 필요한 별칭,
플러그인과 `envPrefix: "STORYBOOK_"`만 두어 앱의 `VITE_` 값을 뺍니다.
Vitest `storybook` project는 루트 vite 설정의 `test.projects`에 둡니다.
API 주소, 프록시, `loadEnv`, 비밀 값은 싣지 않고 모듈 대체는 preview의 `sb.mock`(`{spy: true}`)에서만 합니다.
원문: Storybook의 vite 설정이나 `storybook` project를 바꾸거나, env 값이 필요하거나 모듈을 대체할 때

**1.4** `storySort`는 `{method: "alphabetical", order: ["component", ["ui", "widget"]]}` 하나이고 `includeNames`를 켜지
않습니다.
story는 meta 기본값 story부터 Figma 속성 패널의 값 차례로 씁니다.

**2.1** story 파일은 `ui`, `widget` 부품 폴더의 `<부품>.stories.tsx` 하나이며, 합성의 부품, 진입 파일이 아닌 컴포넌트,
`page`에는 두지 않습니다.
합성 컴포넌트의 meta `component`와 `Meta` 타입은 `Root`(`Panel.Root`)이고 Header, Body는 `args.children`으로 조립합니다.
여러 story 파일이 쓰는 도우미만 `.storybook/<도우미>.ts`에 두고 다른 story 파일의 도우미는 가져오지 않습니다.

**2.2** `title`은 `component/<레이어>/<부품>`을 직접 적고 끝 마디는 부품 폴더 이름이자 Figma `❖` 페이지 이름입니다.
Figma에서 다른 master에 합쳐진 부품도 자기 폴더 이름을 쓰고, 링크는 그 master의 variant 노드에 잇습니다.
원문: 부품 폴더, `title`, Figma 페이지 이름을 바꿀 때

**2.3** export 이름은 그 story의 Figma 속성 값을 PascalCase로 쓰고(`Placeholder`,
`PlaceholderError`) `examples` 칸은 칸 이름을 씁니다.
첫 story는 meta `args` 기본값 story이고 값이 없는 하나뿐인 story만 `Default`이며,
`name`으로 표시 이름을 바꾸지 않습니다.
원문: 첫 story에 붙일 값이 없거나 이름이 전역과 겹칠 때

**3.1** meta는 `const meta = {…} satisfies Meta<typeof 부품>`, story는 `StoryObj<typeof meta>`로 쓰고 `const meta: Meta<…>`
표기는 쓰지 않습니다.
기본 프롭, 필수 프롭, 콜백의 `fn()`은 meta `args`에 두고 story `args`에는 다른 값만 둡니다.

**3.2** 상태는 프롭이면 `args`, 시간과 외부 store는 `beforeEach`(store는 정리 함수를 돌려줌),
조작 뒤에만 생기면 `play`로 만들고, 서버 데이터는 `args`로 넘깁니다.
네트워크 mock, `loaders`, 쿼리 상태가 만드는 로딩, 요청 실패 story는 두지 않되 프로젝트 계약이 직접 조회를 정한 부품만
story mock API를 씁니다.
원문: 모달, portal, 직접 조회 부품의 상태를 만들 때

**3.3** Figma 속성 값과 `examples` 칸마다 story를 하나 두되 값의 조합은 화면이 쓰거나 배치가 달라지는 것만 둡니다.
CSS 의사 클래스로 그리는 Hover, Focus, Pressed와 코드가 아직 받지 않는 값에는 story를 두지 않습니다.
원문: 조합 story를 더하거나 story를 줄일 때

**3.4** 부모의 폭, 여백, 배경에 따라 모양이 바뀌는 부품은 데코레이터로 부모 상자를 재현하고,
클래스는 preview가 가져오는 `.storybook/story-context.css`에 둡니다.
값은 실제 부모 CSS에서 옮겨 출처를 적고 화면에 없는 값은 지어내지 않습니다.

**4.1** story마다 `parameters.design`에 같은 상태인 Figma 노드 URL을 `node-id`까지 두고, meta, 페이지,
섹션 링크는 두지 않습니다.
master가 없는 부품은 링크 없이 meta 위 상자에 코드에만 있음을 `@exception`으로 적습니다.

**4.2** design 링크는 story id와 노드 id의 표(`.storybook/design-links.json`)를 고치고 도구로 story 파일에 쓰며,
파일의 URL을 손으로 고치지 않습니다.
export 이름이나 `title`을 바꾸면 story id가 바뀌므로 표의 키도 고치고 도구를 다시 돌립니다.
도구가 없으면 스크립트부터 만들고, Figma에서 지운 노드는 값을 `null`로 둡니다.

**4.3** Figma와 이름이나 값이 다른 프롭만 meta 위 상자에 `속성=값`과 프롭을 한 줄로 적습니다.

**5.1** 사용 지침과 의도는 Figma에 두고 MDX, `autodocs`, `parameters.docs` 설명은 두지 않습니다.
story 파일의 상자에는 코드에 없는 사실만 적습니다.
설명 페이지가 꼭 필요하면 `addon-docs`를 켤지 먼저 정합니다.

**5.2** Figma 라이브러리의 변경을 모두 반영한 커밋에서 `.storybook/manager.ts`의 `brandTitle`에 그 버전을 적습니다.

**6.1** 모든 story는 `vitest run --project storybook`의 테스트로 실행합니다.
테스트 브라우저에 없는 장치나 외부 시스템 때문에 실패하는 story에만 `tags: ["!test"]`와 이유를 두고(meta에는 달지 않음),
그 밖의 실패는 고칩니다.
부품 층의 러너는 이 addon이라고 프로젝트 계약에 적고, story가 확인하는 상태는 다른 러너로 다시 확인하지 않습니다.

**6.2** `play`가 만든 상태는 같은 `play`의 끝에서 단언하고 `Given`, `When`, `Then`은 쓰지 않습니다.
portal 요소는 `screen.findByRole`, callback은 `fn()`의 `toHaveBeenCalledWith`,
전환 효과가 있는 요소는 `waitFor` 안의 `toBeVisible`로 봅니다.

**6.3** preview의 `parameters.a11y.test`는 `"error"`이고, `"off"`와 규칙이나 요소를 빼는 설정은 쓰지 않습니다.
당장 못 고치는 story만 `"todo"`와 이유를 두고, 위반은 story가 아니라 부품이나 토큰에서 고칩니다.
원문: 기존 프로젝트에 검사를 켜거나 예외를 둘 때

**6.4** 현재 시각을 읽는 story는 `beforeEach`에서 시각을 정하고 `vi`의 가짜 시간은 쓰지 않습니다.
제품 코드의 시각은 preview의 `sb.mock`으로 시각 모듈을 대체해 preview에서 `mockReset`하고,
라이브러리의 `Date.now()`만 `spyOn(…).mockName("")`으로 고정합니다.
원문: story가 현재 시각을 읽을 때

**7.1** 완료 보고 전에 `storybook build`와 `vitest run --project storybook`을 실패 없이 돌립니다.
전체 story 수, `!test`로 뺀 수와 이유, 실행, 통과, 실패 수, `parameters.design` 없는 story 수를 숫자로 적습니다.
원문: 완료를 보고할 때

<!-- rules:end -->
