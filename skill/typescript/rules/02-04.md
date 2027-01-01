---
layer: brief
checkedBy: Biome(배럴 파일, `default`, `import type`)
---

# `index.ts` 배럴 금지와 직접 가져오기

파일에서 직접 가져오고 선언 앞의 `export`로 내보냅니다.
`index.ts` 배럴과 파일 끝의 `export {…}` 목록은 만들지 않지만 부품을 모은 객체는 괜찮습니다.

| 형태 | 판정 |
| --- | --- |
| 역할 폴더나 여러 파일을 `index.ts`로 재노출 | 만들지 않습니다. 배럴이기 때문입니다 |
| 같은 폴더의 부품 파일을 모은 `export const Tabs = { Root, Panel } as const` | 허용합니다. 재노출 계층이 아닌 조립 객체이기 때문입니다 |
| `default` 내보내기 | `vite.config.ts`처럼 도구가 요구하는 계약에만 씁니다 |
| 타입만 가져오기 | `import type`으로 실행 의존과 구분합니다 |

경로 형식은 2.5를 따릅니다.
같은 경로라도 값, 타입 가져오기를 바꾸면 이 규칙을 적용합니다.

참고: [TkDodo: 배럴 파일을 쓰지 마세요](https://tkdodo.eu/blog/please-stop-using-barrel-files),
[Google TS: 이름 붙인 내보내기, default 금지](https://google.github.io/styleguide/tsguide.html#exports),
[TS 핸드북: import type](https://www.typescriptlang.org/docs/handbook/2/modules.html#import-type).

**Incorrect 1 (배럴과 섞인 가져오기로 경계를 흐립니다):**

```ts
import {pagination_default_page_size, formatQuantity, UserProfile} from "./index";
```

**Correct 1 (필요한 파일에서 이름으로 바로 가져옵니다):**

```ts
import type {UserProfile} from "@/type/user-profile";
import {pagination_default_page_size} from "@/constant/pagination";
import {formatQuantity} from "@/util/number/format-quantity";
```

**Incorrect 2 (`default`로 내보내면 사용처마다 다른 이름이 생깁니다):**

```tsx
// component/ui/tabs/tabs.tsx
const Tabs = (props: TabsProps) => {
	return <div role="tablist">{props.children}</div>;
};

export default Tabs;
```

```tsx
// page/settings/settings-page.tsx
import SettingsTabs from "@/component/ui/tabs/tabs";
```

**Correct 2 (선언 앞에 `export`를 붙이면 사용처가 그 이름으로 가져옵니다):**

```tsx
// component/ui/tabs/tabs.tsx
export const Tabs = (props: TabsProps) => <div role="tablist">{props.children}</div>;
```

```tsx
// page/settings/settings-page.tsx
import {Tabs} from "@/component/ui/tabs/tabs";
```
