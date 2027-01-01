---
layer: brief
---

# Storybook 제목의 Figma 라이브러리 반영 버전 표시

Figma 라이브러리의 변경을 모두 반영한 커밋에서 `.storybook/manager.ts`의 `brandTitle`에 그 버전을 적습니다.

`brandTitle`의 예는 `관리자 콘솔 DS 1.1.0`입니다.
공유는 `storybook build`가 만든 `storybook-static`으로 합니다.

참고: [Storybook 문서: 테마와 brandTitle](https://storybook.js.org/docs/configure/user-interface/theming),
[Storybook 문서: 정적 빌드](https://storybook.js.org/docs/sharing/publish-storybook).

**Incorrect 1 (제목에 버전이 없어 어느 라이브러리를 반영했는지 알 수 없습니다):**

```ts
// .storybook/manager.ts
import {addons} from "storybook/manager-api";
import {create} from "storybook/theming/create";

addons.setConfig({
	theme: create({base: "light", brandTitle: "관리자 콘솔"}),
});
```

**Correct 1 (반영한 라이브러리 버전을 제목에 적습니다):**

```ts
// .storybook/manager.ts
import {addons} from "storybook/manager-api";
import {create} from "storybook/theming/create";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Storybook 관리 화면의 설정
//
// brandTitle  코드에 반영된 Figma 라이브러리의 버전을 포함합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
addons.setConfig({
	theme: create({base: "light", brandTitle: "관리자 콘솔 DS 1.1.0"}),
});
```
