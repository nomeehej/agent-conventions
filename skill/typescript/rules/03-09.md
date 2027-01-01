---
layer: full
checkedBy: `check.ts --rule 3.9`(어떤 뜻으로도 쓰지 않는 동사로 시작하는 함수의 이름. 동사의 뜻이 맞는지는 직접 확인)
readWhen: 위에 없는 동작의 이름을 지을 때
---

# 결과나 효과가 드러나는 함수 이름

함수 이름은 동사와 대상이며 찾으면 `find`, 읽어 내면 `get`, 조립하면 `build`, 단위만 바꾸면 `to`입니다.
`process`, `select`, `convert` 같은 모호한 동사는 쓰지 않습니다.

동사는 돌려주는 값이나 효과를, 대상은 그것이 무엇인지를 나타냅니다.
내보낸 함수와 다른 함수 안의 지역 함수에 똑같이 적용합니다.
이름에 도메인을 적는 기준만 다릅니다.

## 동사의 선택

- 한 가지 일에는 동사 하나만 씁니다.
  열 `쓰지 않는 말`은 그 줄의 뜻으로 쓰지 않는 동사입니다.
- 아래 표에서 가장 구체적인 동사를 먼저 찾습니다.
  맞는 동사가 없는 경우에만 `get`을 씁니다.
- `to`는 값 하나의 단위나 타입만 바꾸는 함수에 씁니다.
  입력에서 값이 나온다는 뜻으로 넓게 쓰면 이름으로 하는 일을 알 수 없습니다.
- 반대 동작은 `효과가 있는 함수`의 짝으로 짓습니다.
- 도메인의 동작은 업무에서 부르는 동사를 그대로 씁니다. `submitOrder`와 `cancelBooking`이 그 예입니다.

활성화된 프레임워크 규칙은 층마다 쓰는 동사를 더하거나 이 표의 동사에 그 층의 뜻을 정할 수 있습니다.

## 꺼내기와 찾기

입력이나 저장된 곳에 이미 있는 것을 돌려주는 함수입니다.

| 동사 | 돌려주는 것 | 예 | 쓰지 않는 말 |
| --- | --- | --- | --- |
| `get` | 입력에서 읽어 낸 값 하나. 꺼낸 값, 종류, 상태. 상태가 없다는 `undefined`도 포함합니다 | `getClosedDay(node)` | `retrieve`, `obtain` |
| `find` | 모음이나 저장된 곳에서 조건으로 찾은 하나. 없으면 `undefined` | `findPathWithin(params)` | `search`, `lookup` |
| `pick` | 후보 여럿에서 택한 하나 | `pickNextNode(nodes)` | `choose`, `select` |
| `resolve` | 여러 출처를 순서대로 따져 정한 값 | `resolveBoardUrl(publicUrl)` | `choose`, `determine` |
| `extract` | 글이나 큰 값에서 떼어 낸 일부 | `extractFileName(path)` | |
| `list` | 한 곳에 있는 것의 목록 | `listSkillFiles(folder)` | |
| `collect` | 여러 곳을 돌며 모은 목록 | `collectCalleeNames(node)` | `gather` |
| `read` | 파일, 환경, 화면에서 읽은 값 | `readHookSettings(path)` | |
| `load` | 비동기로 가져온 값 | `loadProductExport()` | `retrieve` |
| `fetch` | HTTP로 가져온 값 | `fetchRelease(url)` | |

## 만들기

입력에 없던 것을 새로 만드는 함수입니다.

| 동사 | 돌려주는 것 | 예 | 쓰지 않는 말 |
| --- | --- | --- | --- |
| `create` | 새 인스턴스, 호출하는 함수, 상태를 가진 것 | `createMaskStream()` | `make`, `new` |
| `build` | 여러 값을 조립한 평범한 객체. 요청, 행, 화면 모델, 오류 본문 | `buildApiError(code)` | `construct`, `assemble`, `compose` |
| `generate` | 호출마다 달라지는 값. ID, 난수, 토큰 | `generateSessionId()` | |
| `merge` | 같은 종류 둘 이상을 합친 하나 | `mergeSettings(base, own)` | `combine` |
| `with` | 값 하나를 바꾸거나 붙인 사본 | `withVersion(text)` | |
| `clone` | 같은 값의 사본 | `cloneDraft(draft)` | `copy` |
| `define` | 설정이나 스키마의 선언 | `defineConfig(options)` | |

`build`의 이름은 끝 낱말로 종류를 적습니다.
`…Row`, `…Error`, `…Step`, `…Request`가 그 예입니다.

fixture와 mock의 데이터를 만드는 함수는 `makeOrders`처럼 `make`로 짓습니다.
다른 함수에는 `make`를 쓰지 않습니다.

## 바꾸기

같은 것을 다른 모양으로 바꾼 사본을 돌려주는 함수입니다.

| 동사 | 돌려주는 것 | 예 | 쓰지 않는 말 |
| --- | --- | --- | --- |
| `to` | 단위나 타입만 바꾼 값 | `toSeconds(milliseconds)` | `convert` |
| `parse` | 글이나 `unknown`을 확인해 읽은 구조 | `parseUndoRefusal(error)` | |
| `format` | 사람이 읽는 글 | `formatNameList(names)` | `render`, `print` |
| `stringify` | 프로그램이 읽는 글. JSON, 쿼리 문자열 | `stringifySearch(params)` | `serialize` |
| `encode`, `decode` | 부호로 바꾼 값과 되돌린 값 | `encodeCursor(page)` | |
| `escape` | 특수 문자를 막은 글 | `escapeHtml(text)` | |
| `normalize` | 같은 뜻의 표준 모양 | `normalizeTicketKey(key)` | `clean`, `sanitize`, `fix` |
| `replace` | 일부를 다른 것으로 바꾼 사본 | `replaceRootSelector(css)` | |
| `mask` | 숨길 부분을 가린 사본 | `maskBytes(bytes, places)` | `hide` |
| `trim`, `truncate`, `pad` | 끝을 다듬은 글, 자른 글, 채운 글 | `truncateTitle(title)` | `shorten`, `cut` |
| `wrap`, `unwrap` | 감싼 값과 벗긴 값 | `wrapLines(text)` | |
| `split`, `join` | 여럿으로 나눈 것과 하나로 이은 것 | `splitTextLines(text)` | `separate`, `concat` |

## 목록과 계산

같은 목록에서 나온 새 목록과 계산한 수를 돌려주는 함수입니다.

| 동사 | 돌려주는 것 | 예 | 쓰지 않는 말 |
| --- | --- | --- | --- |
| `filter` | 조건에 맞는 항목만 남긴 목록 | `filterChangedValues(values)` | |
| `sort` | 순서만 바꾼 목록 | `sortNodes(nodes)` | `order` |
| `group` | 키로 묶은 목록 | `groupNodesByTrack(nodes)` | |
| `move` | 항목 하나의 자리를 옮긴 목록 | `moveItem(params)` | |
| `insert`, `append` | 항목을 넣은 목록 | `appendLine(lines, line)` | |
| `count` | 개수 | `countOpenAsks(asks)` | |
| `sum` | 합 | `sumDays(days)` | `total` |
| `calculate` | 식으로 계산한 수 | `calculateShare(part, whole)` | `compute`, `calc` |
| `measure` | 재어서 얻은 크기나 시간 | `measureTextWidth(text)` | |
| `compare` | 정렬에 쓰는 음수, 0, 양수 | `compareNodesByOrder(a, b)` | |
| `clamp`, `round` | 범위 안으로 넣은 수와 반올림한 수 | `clampPageSize(size)` | |

목록을 돌려주는 함수는 원본을 바꾸지 않습니다.
원본을 바꾸는 정렬은 4.1이 막습니다.

## 판정과 검사

참과 거짓, 또는 검사의 결과를 돌려주는 함수입니다.

| 동사 | 돌려주는 것 | 예 | 쓰지 않는 말 |
| --- | --- | --- | --- |
| `is` | 그것이 어떤 상태인지 | `isFocusLost()` | |
| `has` | 무엇을 가지고 있는지 | `hasOpenAsk(node)` | `contains`, `includes` |
| `can` | 할 수 있는지. 권한과 능력 | `canEditRule(user)` | |
| `should` | 해야 하는지. 화면의 조건 | `shouldShowSummary(node)` | `needs` |
| `check` | 검사해서 찾은 결과 | `checkBoxWidth(lines)` | `inspect`, `test` |
| `validate` | 입력의 오류, 또는 통과 | `validateProductForm(form)` | `verify` |
| `assert` | 조건이 틀리면 예외 | `assertLoggedIn(user)` | |
| `ensure` | 없으면 만들어서 있게 함 | `ensureFolder(path)` | |
| `detect` | 단서로 알아낸 종류 | `detectAgent(env)` | `guess`, `infer` |
| `match` | 패턴과 맞춘 결과 | `matchRoute(path)` | |

## 효과가 있는 함수

바깥을 바꾸는 함수입니다.
반대 동작이 있으면 짝 동사로 짓습니다.

| 짝 | 뜻 |
| --- | --- |
| `add`, `remove` | 모음에 넣고 뺌 |
| `create`, `delete` | 새로 만들고 완전히 지움 |
| `set`, `reset`, `clear` | 값을 정함, 처음 값으로 돌림, 비움 |
| `update` | 있는 것의 일부를 고침 |
| `save`, `load` | 저장하고 가져옴 |
| `read`, `write` | 읽고 씀 |
| `open`, `close` | 열고 닫음 |
| `show`, `hide` | 보이고 숨김 |
| `start`, `stop` | 시작하고 멈춤 |
| `enable`, `disable` | 켜고 끔 |
| `lock`, `unlock` | 잠그고 풂 |
| `register`, `unregister` | 등록하고 뺌 |
| `subscribe`, `unsubscribe` | 구독하고 끊음 |
| `send`, `receive` | 보내고 받음 |
| `import`, `export` | 들여오고 내보냄 |
| `upload`, `download` | 올리고 내려받음 |

짝이 없는 동사는 `apply`, `run`, `sync`, `wait`, `retry`, `cancel`, `log`, `focus`, `scroll`, `toggle`, `mark`,
`record`, `notify`, `copy`, `rename`, `restore`, `undo`입니다.

## 헷갈리는 짝

| 헷갈리는 짝 | 가르는 기준 |
| --- | --- |
| `to`와 `build` | 단위나 타입만 바꾸면 `to`, 필드를 옮기거나 모아 객체를 만들면 `build` |
| `to`와 `parse` | 이미 확인한 값의 타입을 바꾸면 `to`, 틀릴 수 있는 입력을 확인하면 `parse` |
| `get`과 `find` | 모음이나 저장된 곳에서 찾으면 `find`, 받은 값으로 상태 하나를 정하면 `undefined`를 돌려줘도 `get` |
| `get`과 `format` | 상태마다 정해진 문구를 돌려주면 `get`, 값을 넣어 글을 만들면 `format` |
| `get`과 `calculate` | 있는 값을 읽어 내면 `get`, 식으로 셈하면 `calculate` |
| `pick`과 `resolve` | 같은 종류의 후보에서 택하면 `pick`, 출처를 앞에서부터 따지면 `resolve` |
| `build`와 `create` | 평범한 데이터를 돌려주면 `build`, 호출하거나 상태를 가진 것을 돌려주면 `create` |
| `build`와 `with` | 새 객체를 조립하면 `build`, 받은 객체의 사본에 값 하나를 바꾸면 `with` |

## 이름에 적는 대상

- 대상은 지역 함수에도 적습니다. `getState`가 아니라 `getTableState`입니다.
  빼면 부르는 줄만 읽어서는 무엇의 상태인지 알 수 없습니다.
- 도메인이 있는 함수를 내보내면 도메인까지 적습니다. `formatName`이 아니라 `formatAgentName`입니다.
  부르는 줄에는 함수가 있는 파일의 경로가 보이지 않기 때문입니다.
  루트 `util`의 함수처럼 도메인이 없으면 대상만 적습니다.
- 지역 함수에는 파일이 이미 알려 주는 도메인을 적지 않아도 됩니다.
  주문 표 파일과 상품 표 파일에 `getTableState`가 하나씩 있어도 됩니다.
- 입력은 반복하지 않습니다. `buildUserRowFromResponse`가 아니라 `buildUserRow`입니다. 시그니처가 설명하기 때문입니다.
- 반환 타입의 이름보다 호출부가 쓰는 결과 개념을 적습니다. `buildOrderSummaryContent`보다 `buildOrderSummary`입니다.
  요청 계약 자체가 출력이면 `buildUserSaveRequest`처럼 짓습니다.
- 목록 전체를 옮기는 함수보다 항목 하나의 함수를 둡니다.
  `buildUserRow`를 만들고 부르는 곳에서 `.map()`을 씁니다.

지역 함수로 둘지 값으로 둘지는 3.3이 정합니다.
이름을 짓기 전에 4.6에 따라 이미 있는 함수인지 확인합니다.

## 쓰지 않는 동사

직접 짓는 이름의 첫 동사로 쓰지 않습니다.

| 쓰지 않는 동사 | 대신 쓰는 동사 |
| --- | --- |
| `do`, `process`, `manage`, `perform`, `execute` | 결과나 효과를 나타내는 동사 |
| `construct`, `assemble`, `compose` | `build` |
| `retrieve`, `obtain` | `get`, `find`, `load` 가운데 하나 |
| `convert`, `transform`, `map` | `to`, `parse`, `format`, `normalize`, `build` 가운데 하나 |
| `compute`, `calc` | `calculate` |
| `choose`, `select` | `pick`이나 `resolve` |
| `verify` | `validate`나 `check` |
| `guess`, `infer` | `detect` |
| fixture와 mock 밖의 `make` | `create`나 `build` |

| 모호한 이름 | 결과, 효과를 드러낸 이름 |
| --- | --- |
| `makeUserData` | 요청을 조립하면 `buildUserSaveRequest` |
| `mapProductRows` | 행을 조립하면 `buildProductRow` |
| `processUserRows` | 남기는 목록이면 `filterActiveUsers` |
| `toStatusTone` | 상태마다 정해진 색을 돌려주면 `getStatusTone` |
| `toDayText` | 날짜를 글로 만들면 `formatDay` |
| `toTicketKey` | 표기를 하나로 맞추면 `normalizeTicketKey` |
| `getOrderTotal` | 합계를 계산하면 `calculateOrderTotal` |

## 대상이 아닌 이름

- `array.map(...)` 같은 표준 메서드 호출과 `Promise`의 `resolve`, `reject`
- 생성기, 프레임워크, 외부 계약이 정한 이름. 바꾸거나 감싸지 않습니다
- `handle`, `use`, `on`으로 시작하는 이름. 프레임워크 규칙을 따릅니다

참고: [Rust API 가이드: 변환 함수 접두사 to_](https://rust-lang.github.io/api-guidelines/naming.html#c-conv),
[Effective Dart: 값을 돌려주는 함수와 `to___()`의 이름](https://dart.dev/effective-dart/design#names),
[Kotlin 코딩 규칙: 함수 이름은 동사](https://kotlinlang.org/docs/coding-conventions.html#choose-good-names),
[PowerShell 문서: 동의어를 쓰지 않는 승인된
동사](https://learn.microsoft.com/powershell/scripting/developer/cmdlet/approved-verbs-for-windows-powershell-commands),
[Java 튜토리얼: `to`, `with`, `get`의 뜻](https://docs.oracle.com/javase/tutorial/datetime/overview/naming.html),
[Swift API 가이드: 불필요한 낱말 빼기](https://www.swift.org/documentation/api-design-guidelines/#omit-needless-words),
[Google JavaScript 가이드: 메서드 이름은 동사구](https://google.github.io/styleguide/jsguide.html#naming-method-names),
[Google TypeScript 가이드: 타입 정보는 이름에서 빼기](https://google.github.io/styleguide/tsguide.html#naming-style),
[es-toolkit 문서: 새 배열을 돌려주는 `sortBy`](https://es-toolkit.dev/reference/array/sortBy.html),
[MDN: `Object.groupBy()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy),
[React 문서: 컨텍스트 객체를 만드는 `createContext`](https://react.dev/reference/react/createContext),
[naming-cheatsheet: 동작과 문맥, `is`, `has`, `should`](https://github.com/kettanaito/naming-cheatsheet).

**Incorrect 1 (입력, 구현 동작, 결과를 나타내지 않는 동사를 이름에 쓰고 `to`를 변환이 아닌 일에 씁니다):**

```ts
// page/product-detail/_function/make-user-data.ts
export const makeUserData = (formValues: UserFormValues) => {
	// …
};
```

```ts
// page/product-detail/_function/map-response-to-model.ts
export const mapResponseToModel = (response: UserResponse) => {
	// …
};
```

```ts
// page/product-detail/_function/process-user-rows.ts
export const processUserRows = (rows: UserRow[]) => {
	// …
};
```

```ts
// page/product-detail/_function/to-status-tone.ts
export const toStatusTone = (status: string) => {
	// …
};
```

```ts
// page/product-detail/_function/get-order-total.ts
export const getOrderTotal = (lines: OrderLine[]) => {
	// …
};
```

**Correct 1 (결과의 역할에 맞는 동사와 출력 이름을 씁니다):**

```ts
// page/product-detail/_function/build-user-save-request.ts

export const buildUserSaveRequest = (formValues: UserFormValues) => {
	// …
};
```

```ts
// page/product-detail/_function/build-user-row.ts
export const buildUserRow = (user: User) => {
	// …
};
```

```ts
// page/product-detail/_function/filter-active-users.ts
export const filterActiveUsers = (rows: UserRow[]) => {
	// …
};
```

```ts
// page/product-detail/_function/get-status-tone.ts
export const getStatusTone = (status: string) => {
	// …
};
```

```ts
// page/product-detail/_function/calculate-order-total.ts
export const calculateOrderTotal = (lines: OrderLine[]) => {
	// …
};
```

**Incorrect 2 (받은 값으로 표의 상태를 정하는 함수를 찾는 함수처럼 `find`로 짓습니다):**

```ts
// page/orders/_function/build-order-table.ts

export const buildOrderTable = (rows: OrderRow[], isLoading: boolean) => {
	const findTableState = () => {
		if (isLoading) return "loading";
		if (rows.length === 0) return "empty";

		return undefined;
	};

	return {rows, state: findTableState()};
};
```

**Correct 2 (`undefined`도 표의 상태 하나이므로 `get`으로 짓습니다):**

```ts
// page/orders/_function/build-order-table.ts

export const buildOrderTable = (rows: OrderRow[], isLoading: boolean) => {
	const getTableState = () => {
		if (isLoading) return "loading";
		if (rows.length === 0) return "empty";

		return undefined;
	};

	return {rows, state: getTableState()};
};
```
