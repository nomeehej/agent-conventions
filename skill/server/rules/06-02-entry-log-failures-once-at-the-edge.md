---
layer: brief
---

# 바깥 경계에서 한 번만 남기는 오류 기록

처리하지 못한 오류는 잡는 자리에서 `logError({place, error})`로 한 번만 남기며, 거절은 남기지 않습니다.
비밀값, 요청 본문, `params` 전체, DB 오류 메시지는 적지 않고, `console`은 `log` 모듈에서만 씁니다.
`place`는 요청이면 주소의 틀(`DELETE /orders/:id`), 그 밖에는 하던 일의 이름입니다.

층마다 잡아서 남기고 다시 던지면 오류 하나가 여러 줄이 되어 몇 번 났는지 모릅니다.

## 남기는 것

| 일 | 로그 |
| --- | --- |
| `onError`에 닿은 오류, 타이머의 실패, 이어 가기로 한 바깥 호출의 실패 | `logError({place, error})` 한 번 |
| service가 돌려준 거절 | 오류로 남기지 않습니다. 정상인 답입니다 |
| 업무에서 나중에 찾아볼 일(누가 취소했는지) | 로그가 아니라 표에 저장합니다 |

## 적지 않는 것

| 값 | 까닭 |
| --- | --- |
| 비밀번호, 세션 값, 토큰, 연결 문자열 | 로그를 보는 사람이 그대로 쓸 수 있습니다 |
| 요청 본문, `params` 전체 | 새 필드가 생기면 함께 나갑니다. 필요한 ID만 적습니다 |
| DB 오류의 메시지 | 쿼리에 넣은 값이나 잘못된 값이 그대로 들어 있습니다. 원인의 `code`만 적습니다 |

오류를 가려내는 데 필요한 것은 셋입니다.

| 필드 | 값 |
| --- | --- |
| `place` | 요청이면 방법과 주소의 틀(`DELETE /orders/:id`), 그 밖에는 하던 일의 이름 |
| `reason` | 원인의 `code`. 없으면 메시지 |
| `frames` | 스택에서 메시지를 뺀 위치 몇 줄 |

주소의 틀을 적으면 ID가 로그에 남지 않습니다.
`console`은 `logError`가 있는 `log` 모듈에서만 씁니다.

참고: [OWASP: 로그에 적지 않을 값](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

**Incorrect 1 (service가 받은 값 전체를 남기고 다시 던져서 `onError`가 또 남깁니다):**

```ts
// src/module/coupon/_service/end-coupon.ts
export const endCoupon = async (database: Database, params: EndCouponParams) => {
	try {
		const coupon = await saveCouponExpiry(database, {code: params.code, expiresAt: params.now});
		if (coupon === undefined) return {status: "no_coupon"} as const;

		return {status: "ended"} as const;
	} catch (error) {
		console.error("endCoupon failed", params, error);
		throw error;
	}
};
```

**Correct 1 (service는 잡지 않고, 기록은 `logError` 하나가 값 없이 남깁니다):**

```ts
// src/module/coupon/_service/end-coupon.ts
export const endCoupon = async (database: Database, params: EndCouponParams) => {
	const coupon = await saveCouponExpiry(database, {code: params.code, expiresAt: params.now});
	if (coupon === undefined) return {status: "no_coupon"} as const;

	return {status: "ended"} as const;
};
```

```ts
// src/module/log/_service/log-error.ts
const log_frame_count = 5;

interface LogErrorParams {
	place: string;
	error: unknown;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 기록
//
// @desc     오류가 발생한 위치, 원인, 호출 경로를 한 줄의 JSON으로 기록합니다.
// @caution  Drizzle과 DB의 오류 메시지에는 쿼리의 값이 포함되므로, code가 있는 경우 메시지 대신 code를 기록합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const logError = (params: LogErrorParams) => {
	const error = params.error instanceof Error ? params.error : new Error("Error가 아닌 값");
	const source = error.cause instanceof Error ? error.cause : error;
	const reason = "code" in source ? String(source.code) : source.message;
	const lines = error.stack === undefined ? [] : error.stack.split("\n").map((line) => line.trim());
	const frames = lines.filter((line) => line.startsWith("at ")).slice(0, log_frame_count);

	console.error(JSON.stringify({level: "error", place: params.place, reason, frames}));
};
```
