---
layer: brief
---

# 매개변수별 표기 대신 함수 변수 타입 지정

기존 호출 계약이 있거나 바꿔 꽂히는 구현이 둘 이상이면 함수 변수에 타입을 붙입니다.
그 밖에는 매개변수 타입을 직접 적습니다.

```ts
const openSelectedRow: RowActions["onSelect"] = (row) => openRow(row.id);
```

| 상황 | 타입 표기 |
| --- | --- |
| `interface`, 객체 계약, 프레임워크 별칭이 있음 | 기존 호출 계약을 함수 변수에 붙입니다 |
| 계약에 콜백 필드가 있음 | `Contract["onSelect"]`로 가져옵니다 |
| 같은 시그니처를 쓰는 구현이 둘 이상이고 같은 호출 자리(콜백 인자, 조회표 값)에 서로 바꿔 꽂힘 | 함수 타입 별칭을 선언합니다 |
| 맞는 계약이 없고 구현이 하나뿐이거나, 시그니처가 우연히 같을 뿐 바꿔 꽂히지 않음 | 매개변수 타입을 직접 적습니다. 별칭을 새로 만들지 않습니다 |

문맥으로 추론되는 일회성 인라인 콜백은 대상이 아닙니다.
쓰지 않는 계약 매개변수는 1.4에 따라 남깁니다.

참고: [React 문서: DOM 이벤트 타입 붙이기](https://react.dev/learn/typescript#typing-dom-events),
[TS 핸드북: 함수 타입 표현식](https://www.typescriptlang.org/docs/handbook/2/functions.html#function-type-expressions).

**Incorrect 1 (계약이 있어도 시그니처를 다시 적습니다):**

```ts
interface UserLabels {
	getRoleLabel: (role: UserRole) => string;
	getActiveLabel: (isActive: boolean) => string;
}

const getRoleLabel = (role: UserRole): string => {
	return role === "admin" ? "관리자" : "직원";
};
```

**Correct 1 (이미 있는 계약에서 시그니처를 가져와 함수 전체에 타입을 붙입니다):**

```ts
interface UserLabels {
	getRoleLabel: (role: UserRole) => string;
	getActiveLabel: (isActive: boolean) => string;
}

const getRoleLabel: UserLabels["getRoleLabel"] = (role) => role === "admin" ? "관리자" : "직원";
```

**Incorrect 2 (같은 자리에 꽂히는 구현마다 매개변수와 반환 타입을 다시 적습니다):**

```ts
const trimRequest = (request: string): string => {
	return request.trim();
};

const normalizeSearchRequest = (request: string): string => {
	return request.replaceAll(/\s+/g, " ").trim();
};

export const sendRequest = (request: string, normalizeRequest: (request: string) => string): Promise<void> => {
	return client.post("/requests", normalizeRequest(request));
};

sendRequest(" 초록 셔츠 ", trimRequest);
sendRequest(" 초록   셔츠 ", normalizeSearchRequest);
```

**Correct 2 (같은 자리에 바꿔 꽂히는 구현이 둘 이상이면 함수 타입 별칭을 선언합니다):**

```ts
type NormalizeRequest = (request: string) => string;

const trimRequest: NormalizeRequest = (request) => request.trim();

const normalizeSearchRequest: NormalizeRequest = (request) => request.replaceAll(/\s+/g, " ").trim();

export const sendRequest = (request: string, normalizeRequest: NormalizeRequest): Promise<void> => client.post("/requests", normalizeRequest(request));

sendRequest(" 초록 셔츠 ", trimRequest);
sendRequest(" 초록   셔츠 ", normalizeSearchRequest);
```
