---
layer: full
readWhen: route 주소에서 모듈 뒤에 다른 명사가 올 때
checkedBy: `check.ts --rule 1.2`(역할 폴더 밖의 파일, 하위 폴더, 접미사, 하나만 내보내는 파일의 이름)
---

# 모듈 바로 아래의 파일과 역할 폴더

모듈 바로 아래에는 `<모듈>.route.ts`, `<모듈>.schema.ts`와 테스트만 두고, 나머지는 파일이 하나여도 `_service`, `_query`,
`_function`, `_constant`, `_type`에 둡니다.
파일 이름은 내보낸 것(`_constant`는 주제)이며 `.service.ts` 접미사와 하위 폴더는 두지 않습니다.

HTTP에 닿는 두 파일은 이름의 접미사로, 나머지는 파일이 하나여도 폴더로 역할을 나타냅니다.
역할 폴더 이름은 린트가 층을 알아보는 표시이기도 합니다(7.1).

## 구성

| 자리 | 담는 것 | 파일 이름 |
| --- | --- | --- |
| 모듈 바로 아래 | HTTP 계약과 핸들러 | `<모듈>.route.ts` |
| 모듈 바로 아래 | 요청과 응답의 모양 | `<모듈>.schema.ts` |
| `_service` | 업무 동작 | 내보낸 함수의 이름 |
| `_query` | 실행하는 SQL | 내보낸 함수의 이름 |
| `_function` | 순수한 판단과 계산 | 내보낸 함수의 이름 |
| `_constant` | 모듈의 상수 | 주제. 하나뿐이면 모듈의 이름 |
| `_type` | 여러 파일이 쓰는 모양 | 타입의 이름 |

## 유의 사항

- route 파일은 하나가 기본입니다. 주소에서 모듈 뒤에 다른 명사가 오고 그 명사의 주소가 둘이 되면 나눕니다.
  `/orders/{id}/notes`는 `order-note.route.ts`와 `order-note.schema.ts`이고 `createOrderNoteRoute`를 내보냅니다.
- 역할 폴더는 넣을 파일이 생길 때 만듭니다. 빈 폴더를 미리 만들지 않습니다.
- 역할 폴더 안에 폴더를 두지 않습니다. 파일이 많으면 이름의 앞 낱말로 찾습니다.
- 역할 폴더의 파일 이름에 `.service.ts` 같은 접미사를 붙이지 않습니다. 폴더가 이미 말합니다.
- 폴더 이름 하나는 뜻 하나입니다. `_query`는 모듈 안에만 두고, 실행하지 않는 SQL 조각은 `database/_sql`에 둡니다.
- 테스트는 대상 파일 옆에 둡니다. 테스트 파일의 이름은 테스트 규칙이 정합니다.

**Incorrect 1 (service와 판단 함수가 모듈 바로 아래에 있고 `_query`가 두 뜻으로 쓰입니다):**

```text
src/
├── module/order/
│   ├── order.route.ts
│   ├── order.service.ts
│   ├── validate-order-cancellation.ts
│   └── _query/
│       └── write/save-order.ts
└── database/
    └── _query/build-sale-condition.ts
```

**Correct 1 (route와 schema만 모듈 바로 아래에 두고 실행하는 query와 SQL 조각의 이름을 나눕니다):**

```text
src/
├── module/order/
│   ├── order.route.ts
│   ├── order.route.integration.test.ts
│   ├── order.schema.ts
│   ├── _service/cancel-order.ts
│   ├── _function/validate-order-cancellation.ts
│   └── _query/save-order.ts
└── database/
    ├── table/order.table.ts
    └── _sql/build-sale-condition.ts
```

**Incorrect 2 (service가 접미사를 붙인 파일로 모듈 바로 아래에 있습니다):**

```ts
// src/module/order/order.service.ts
export const isCancelable = (status: string) => status === "placed";
```

**Correct 2 (내보낸 것의 이름을 파일 이름으로 쓰고 역할 폴더에 둡니다):**

```ts
// src/module/order/_function/is-cancelable.ts
export const isCancelable = (status: string) => status === "placed";
```
