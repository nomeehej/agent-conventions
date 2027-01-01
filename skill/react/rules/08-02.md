---
layer: full
readWhen: 상태를 새로 두거나 옮길 때
---

# 값의 소유자와 수명에 따른 상태 도구 선택

서버 값은 react-query, 링크로 같아야 할 값은 search 파라미터에 둡니다.
묶음 안 UI는 `useState`와 `Context`, 묶음 밖에서도 읽는 UI는 `Zustand`입니다.

상태 도구는 값의 수명과 소유자로 선택합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"링크를 공유해도<br>같은 화면이 열리는가?"} -- 아니요 --> q2{"서버가 소유하는가?"} -- 아니요 --> q3{"묶음 밖에서도<br>읽는가?"} -- 아니요 --> r4("useState, useReducer<br>묶음 안 공유는 Context 추가")
	q1 -- 예 --> r1("search 파라미터")
	q2 -- 예 --> r2("react-query")
	q3 -- 예 --> r3("Zustand")
```

| 상태의 소유자 | 기본 도구 |
| --- | --- |
| 로컬 UI | `useState` 또는 `useReducer` |
| 한 컴포넌트 묶음에서 공유하는 UI | `useState` + `Context` |
| 전역 클라이언트 | `Zustand` |
| 서버 | `@tanstack/react-query` |
| 링크를 공유해도 같은 화면이 열려야 하는 값 | 라우트 search 파라미터. 라우터의 search API나 URL 상태 라이브러리로 읽고 씁니다 |

## 혼동하기 쉬운 상태

| 혼동하기 쉬운 상태 | 소유 기준 |
| --- | --- |
| 새로 고침, 뒤로 가기, 링크 공유로 유지할 필터, 정렬, 페이지, 선택 행 | search 파라미터에 두고 `useState`로 복제하지 않습니다 |
| 열림, 닫힘, 마우스 올림, 입력 중인 임시 값 | 주소에 올리지 않습니다 |
| 합성 부품이나 작은 묶음의 두세 단계 아래에서 공유하는 UI | `useState`가 소유하고 `Context`로 전달합니다 |
| 묶음 밖의 화면, 레이아웃에서도 읽거나 바꾸는 UI | `Context`를 위로 올리지 않고 전역 스토어로 옮깁니다. 탭 `selectedId`처럼 파생이 아닌 값도 같습니다 |

서버 상태는 내용물이 쿼리 키로, search 파라미터는 같은 `urlParsers`나 라우트의 search 스키마로 직접 읽습니다.
둘 다 내용물 사이에 프롭으로 전달하지 않습니다.
`Context`는 전역 상태 도구가 아니라 묶음 안의 전달 수단입니다.

참고: [React 문서: 컴포넌트 사이 상태 공유](https://react.dev/learn/sharing-state-between-components),
[TanStack: 서버 상태](https://tanstack.com/query/latest/docs/framework/react/guides/does-this-replace-client-state),
[TkDodo: React Query와 상태 관리](https://tkdodo.eu/blog/react-query-as-a-state-manager).

**Incorrect 1 (전역 값과 서버 값까지 `useState`가 소유합니다):**

```ts
const [isOpen, setIsOpen] = useState(false);
const [theme, setTheme] = useState<Theme>("light");

const responseUserGetItemSuspense = useUserGetItemSuspense();
const [userName, setUserName] = useState(responseUserGetItemSuspense.data.name);
```

**Correct 1 (값의 소유자에 맞는 도구를 씁니다):**

```ts
const [isOpen, setIsOpen] = useState(false);
const themeStore = useThemeStore();

const responseUserGetItemSuspense = useUserGetItemSuspense();
```

**Incorrect 2 (링크 공유로 유지할 목록 필터를 `useState`에 둡니다):**

```ts
const [keyword, setKeyword] = useState("");
const [page, setPage] = useState(1);
```

**Correct 2 (주소가 소유한 값은 search 파라미터로 읽고 씁니다):**

```ts
const [urlParams, setUrlParams] = useQueryStates(urlParsers);
```

**Incorrect 3 (묶음 밖의 화면이 읽는 값을 `Context`로 앱 루트까지 올려 전역 스토어처럼 씁니다):**

```ts
const ThemeContext = createContext<Theme>("light");
```

**Correct 3 (묶음 밖에서도 읽는 값은 전역 스토어가 소유합니다):**

```ts
const themeStore = useThemeStore();
```

**Correct (합성 컴포넌트 안에서 부품끼리 나눠 쓰는 상태는 `Context`로 내려보냅니다):**

```tsx
// component/ui/tabs/tabs-root.tsx
interface TabsContextValue {
	selectedId: string;
	onSelect: (id: string) => void;
}

export const TabsContext = createContext<TabsContextValue | null>(null);

export interface TabsRootProps {
	defaultId: string;
	children: ReactNode;
}

export const TabsRoot = (props: TabsRootProps) => {
	const [selectedId, setSelectedId] = useState(props.defaultId);

	return <TabsContext value={{ selectedId, onSelect: setSelectedId }}>{props.children}</TabsContext>;
};
```
