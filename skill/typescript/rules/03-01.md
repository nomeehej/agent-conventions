---
layer: brief
checkedBy: Biome(식 본문), `check.ts`(`if`의 형식과 빈 줄), `check.ts --rule 3.1`(`function` 선언과 메서드 축약형. 단정 함수와 `this`의 `@exception`은 제외)
---

# 함수의 `const` 화살표 선언

함수는 `function`이나 메서드 축약형 대신 `const` 화살표로 쓰고 한 문장짜리 `if`는 중괄호 없이 한 줄에 씁니다.
클래스 메서드, 제너레이터, 오버로드, 이름이 필요한 프레임워크 콜백은 예외입니다.
`this`가 필요한 함수는 상자에 `@exception`을 적고 그대로 둡니다.

## 선언과 본문 형식

본문이 값을 돌려주는 식 하나뿐이면 중괄호와 `return` 없이 식 본문으로 씁니다.
문장이 있으면 블록으로 열고 값을 반환할 때 `return`을 적습니다.
식 본문이 객체 리터럴이면 `({…})`처럼 괄호로 감쌉니다.

| 대상 | 선언, 본문 형식 |
| --- | --- |
| 이름 붙인 함수 | 식 하나면 `const name = (…) => 식`, 문장이 있으면 `const name = (…) => { … }` |
| 객체에 담긴 함수 | `name: (…) => 식`이나 `name: (…) => { … }`. 메서드 축약형은 쓰지 않습니다 |
| 일회성 인라인 콜백 | 같은 기준입니다. `rows.map((row) => row.id)`. 프레임워크 규칙이 이름을 요구하는 콜백만 이름 있는 `function` 식으로 넘깁니다 |
| 커링의 바깥 화살표 | `(id) => (event) => { … }`처럼 안쪽 함수만 블록으로 엽니다 |
| 클래스 메서드 | 메서드 문법을 유지하고 화살표 필드로 바꾸지 않습니다 |
| 제너레이터 | `function*` 문법을 씁니다 |
| 오버로드 | `function` 선언을 허용합니다. 호출 시그니처 타입을 `const`에 붙일 수 있으면 그쪽을 씁니다 |

## `function` 선언을 쓰지 않는 이유

변수와 눈으로 구분하려고 함수만 `function`으로 선언하지 않습니다.
역할은 `handle` 접두사나 동사로 시작하는 이름이 드러냅니다.

| 이유 | 내용 |
| --- | --- |
| 이미 있는 함수 타입 | `const handleClick: MouseEventHandler = …`처럼 `const`에는 타입을 통째로 붙입니다. `function` 선언에는 붙일 문법이 없어 매개변수마다 타입을 다시 적습니다 |
| 훅이나 래퍼가 돌려주는 함수 | 결과를 `const`로 받아야 해서 한 본문에 두 형식이 섞입니다 |
| 타입 좁히기 | `function` 선언은 선언보다 먼저 부를 수 있어 바깥 `const`에서 `undefined`를 뺀 결과가 본문 안에서 풀립니다. 화살표 `const` 안에서는 유지됩니다 |

## 분기 본문

`if`의 본문이 문장 하나이고 `if`와 함께 한 줄에 들어가면 중괄호 없이 씁니다.
`return`, `throw`, 함수 호출이 모두 같습니다.
분기마다 무엇을 하는지 위에서 아래로 이어 읽힙니다.

| 분기 본문 | 형식 |
| --- | --- |
| 문장 하나이고 한 줄에 들어감 | `if (조건) return 값;`, `if (조건) throw new Error(…);`, `if (조건) dialog.close();` |
| 문장이 둘 이상이거나 한 줄에 안 들어감 | 중괄호 블록. 중괄호 없이 본문만 다음 줄로 내리지 않습니다 |
| 본문이 다시 `if`나 반복문이거나 본문에 도구의 지시가 있음 | 중괄호 블록 |
| `else`가 있음 | 갈래가 모두 한 줄에 들어가면 모두 중괄호 없이, 하나라도 안 들어가면 모두 블록 |

한 줄의 너비는 프로젝트 포매터가 그 파일에 적용하는 `lineWidth`입니다.

## 빠져나가는 `if`와 빈 줄

`else` 없이 `return`, `throw`, `continue`, `break`로 끝나는 `if`는 바로 위에서 만든 값에 붙여 씁니다.
값을 만들고 확인하는 두 문장이 한 단계이므로, 빈 줄은 다음 단계가 시작하는 곳에만 둡니다.

| 자리 | 빈 줄 |
| --- | --- |
| 값을 선언한 문장과 바로 아래에서 그 값을 보고 빠져나가는 `if` | 없음. 선언이 여러 줄이거나 `if`가 블록이어도 같습니다 |
| 이어지는 빠져나가는 `if` 사이 | 없음 |
| 마지막으로 빠져나가는 `if`와 다음 문장 | 하나. 다음 문장이 `return`이나 빠져나가지 않는 `if`여도 같습니다 |
| 값을 선언한 문장과 빠져나가지 않는 `if` | 하나. 값을 확인하는 문장이 아니라 그 값으로 일하는 다음 단계입니다 |
| 선언한 문장과 그 값을 보지 않는 `if` | 하나. `if`가 보는 값의 선언 바로 아래로 옮길 수 있으면 옮깁니다 |

두 문장 사이에 도구의 지시가 있으면 이 기준을 적용하지 않습니다.
분기의 형식과 이 빈 줄은 7.1의 `check.ts`가 검사합니다.

## `this`를 쓰는 함수

**`this`를 쓰는 함수는 기계적으로 치환하지 않습니다.**
축약 메서드의 `this`는 호출 방식에 따라 달라집니다.
화살표는 선언된 바깥 스코프의 `this`를 사용합니다.
외부 콜백이 호출 시점의 `this`를 요구하면 계약을 유지하고 선언의 상자에 `@exception`을 적습니다.

참고: [Airbnb JS 가이드: 함수 선언 대신 표현식](https://github.com/airbnb/javascript#functions--declarations),
[MDN: 화살표 함수와 this](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions),
[ESLint 문서: curly](https://eslint.org/docs/rules/curly),
[wsl: 확인하는 값에만 붙이는 if](https://github.com/bombsimon/wsl/blob/v4.2.1/doc/rules.md).

**Incorrect 1 (이름 붙인 함수를 `function`으로 선언합니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 제목의 공백 정리
//
// @desc     검색어와 비교할 수 있도록 연속된 공백을 한 칸으로 줄이며, 앞뒤의 공백을 제거한 제목을 반환합니다.
// @example  ("  초록   셔츠 ") → "초록 셔츠"
// @example  ("초록\n셔츠") → "초록 셔츠"
// @example  ("   ") → ""
// -----------------------------------------------------------------------------------------------------------------------------------------
export function normalizeTitle(rawTitle: string): string {
	return rawTitle.trim().replace(/\s+/g, " ");
}
```

**Correct 1 (같은 함수를 `const` 화살표와 식 본문으로 선언합니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 제목의 공백 정리
//
// @desc     검색어와 비교할 수 있도록 연속된 공백을 한 칸으로 줄이며, 앞뒤의 공백을 제거한 제목을 반환합니다.
// @example  ("  초록   셔츠 ") → "초록 셔츠"
// @example  ("초록\n셔츠") → "초록 셔츠"
// @example  ("   ") → ""
// -----------------------------------------------------------------------------------------------------------------------------------------
export const normalizeTitle = (rawTitle: string): string => rawTitle.trim().replace(/\s+/g, " ");
```

**Incorrect 2 (값을 만든 문장과 확인하는 `if`를 떼어 줄마다 빈 줄이 생깁니다):**

```ts
export const readStoredFilter = (storageKey: string): ProductFilter | undefined => {
	const stored = localStorage.getItem(storageKey);

	if (stored === null) return undefined;

	const parsed: unknown = JSON.parse(stored);

	if (!isProductFilter(parsed)) return undefined;

	return parsed;
};
```

**Correct 2 (값과 확인을 붙이고 다음 단계 앞에만 빈 줄을 둡니다):**

```ts
export const readStoredFilter = (storageKey: string): ProductFilter | undefined => {
	const stored = localStorage.getItem(storageKey);
	if (stored === null) return undefined;

	const parsed: unknown = JSON.parse(stored);
	if (!isProductFilter(parsed)) return undefined;

	return parsed;
};
```

**Correct (클래스 메서드와 제너레이터는 그대로 둡니다):**

```ts
export class ProductCursor {
	private buffer: Product[] = [];

	*pages(): Generator<Product[]> {
		yield this.buffer;
	}

	reset(): void {
		this.buffer = [];
	}
}
```
