---
title: Derive Subsets With Indexed Access Instead of `Pick`
titleKo: 부분집합은 `Pick` 대신 인덱스 접근 `interface`로 파생합니다
impact: HIGH
impactDescription: 뽑은 필드의 이름, 출처, 선택 여부를 선언에서 바로 읽을 수 있습니다
appliesWhen:
  - 기존 타입의 일부 필드만 담는 형태를 선언, 변경할 때
  - `Pick`, `Omit`, `Partial`, `Required`, `Extract`, `NonNullable`을 쓸 때
  - 제외: 필드 이름, 타입, 선택 여부가 모두 같아 기존 타입을 그대로 참조하는 경우
reviewWith: types-reuse-existing-contracts-before-new-types, types-document-custom-types-and-shapes
tags: types
---

## Derive Subsets With Indexed Access Instead of `Pick`

**Impact: HIGH (뽑은 필드의 이름, 출처, 선택 여부를 선언에서 바로 읽을 수 있습니다)**

### 필드를 뽑는 방식

기존 계약의 일부 필드는 `interface`에 `원본["필드"]`로 적고 `Pick`은 쓰지 않습니다.
`Pick`은 선언에서 필드와 그 `?`, `readonly`가 보이지 않습니다.
뽑은 필드가 타입 인자 안의 문자열로만 남기 때문입니다.
필드 선언으로 검색해도 걸리지 않습니다.
계약 전체를 재사용할지는 `types-reuse-existing-contracts-before-new-types`가 정합니다.

| 원본에 필드가 추가될 때 | 선언 방식 | 예 |
| --- | --- | --- |
| 따라 늘면 안 됨 | `interface` + 인덱스 접근 | `UserPreview`에는 새 `ssn` 필드가 들어오지 않습니다 |
| 따라 늘어야 함 | `Omit<원본, "뺄 이름">` | 외부 계약의 필드 추가를 그대로 받습니다 |
| 전체 필드를 선택 또는 필수로 바꾸면서 원본의 필드 추가도 따라야 함 | `Partial`, `Required` | 필드 추가를 따라가는 형태에만 씁니다 |
| 필드 하나의 타입만 필요함 | 인덱스 접근 별칭 | `type ProductId = ProductRecord["id"]` |

`Omit`은 제외한 이름이 원본에서 사라져도 오류가 나지 않습니다.
원본에서 필드 이름을 바꾸거나 지울 때는 그 이름을 뺀 `Omit`을 검색해 함께 고칩니다.
`ReturnType`, `Parameters`, `Awaited`는 대상이 아닙니다.
필드를 뽑는 연산이 아니기 때문입니다.

### 값을 좁혀 받는 방식

값을 좁히거나 필수로 바꿀 때도 원시 타입을 다시 적지 않고 원본에서 파생해 출처를 남깁니다.

| 필드 값을 원본과 다르게 받을 때 | 적는 법 | 예 |
| --- | --- | --- |
| 필드 값 중 일부만 받음 | `Extract<원본["필드"], 좁힌 타입>` | `TableCellProps`의 `padding` 중 `normal`, `none`만 받습니다 |
| 원본이 비워 두는 필드를 필수로 받음 | `NonNullable<원본["필드"]>` | `align: NonNullable<TableCellProps["align"]>` |
| 유니언 계약 중 한 갈래만 받음 | `Extract<원본, 판별 필드>` | `Extract<TextFieldProps, { variant?: "outlined" }>` |

### 선택, 읽기 전용 보존

| 보존할 계약 | 적는 법 |
| --- | --- |
| 선택 필드의 키 생략 | `?`를 직접 붙입니다. 없으면 `string \| undefined`여도 필수 필드입니다 |
| 읽기 전용 필드 | `readonly`를 직접 붙입니다. 인덱스 접근만으로는 복사되지 않습니다 |
| `exactOptionalPropertyTypes`가 켜진 프로젝트의 선택 필드 | `name?: Required<Src>["name"]`으로 `undefined` 대입을 막습니다. 옵션이 꺼진 프로젝트는 `Src["name"]`으로 충분합니다 |

참고: [Google TS: Pick과 매핑 타입](https://google.github.io/styleguide/tsguide.html#mapped-conditional-types),
[TS 핸드북: 인덱스 접근 타입](https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html),
[TS 핸드북: 유틸리티 타입 Omit](https://www.typescriptlang.org/docs/handbook/utility-types.html#omittype-keys).

**Incorrect 1 (`Pick`으로 뽑으면 필드와 선택 여부가 선언에 보이지 않습니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/01-incorrect.ts

**Correct 1 (필드마다 출처를 인덱스 접근으로 가져오고 `?`, `readonly`를 직접 적습니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/02-correct.ts

**Incorrect 2 (인덱스 접근으로 옮기면서 선택 여부와 읽기 전용 속성을 누락합니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/03-incorrect.ts

**Correct 2 (여러 계약에서 필드를 모으고 `?`, `readonly`를 직접 적습니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/04-correct.ts

**Incorrect 3 (원본의 필드 추가를 따라가야 하는 형태를 인덱스 접근으로 닫아 새 필드를 놓칩니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/05-incorrect.ts

**Correct 3 (원본의 필드 추가를 따라가야 하는 형태는 `Omit`으로 뺍니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/06-correct.ts

**Incorrect 4 (좁힌 값을 원시 타입으로 다시 적어 원본과의 연결이 사라집니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/07-incorrect.ts

**Correct 4 (원본 필드를 `NonNullable`, `Extract`로 파생해 출처와 좁힘을 함께 남깁니다):**

<<< ../examples/types-derive-subsets-with-indexed-access/08-correct.ts
