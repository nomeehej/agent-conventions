---
layer: full
readWhen: 오래 쓰는 객체가 시각을 쓰거나, 인자가 넷이 되거나, DB가 값을 만들 때
checkedBy: Biome(`_*` 폴더, `_sql`, `util`의 `dayjs()`, `new Date()`, `Date.now()`)
---

# `database`를 앞에, 값을 뒤에 두는 인자의 순서

DB를 쓰는 service와 query는 `database`나 `transaction`을 첫 인자, 오래 쓰는 객체를 다음, 값을 마지막 인자 하나로
받습니다.
지금 시각은 route와 타이머가 읽어 `params.now`로 넘기고 DB의 `now()`나 열의 기본값에 맡기지 않으며, 새 ID와 토큰은
service가 만듭니다.

## 인자의 순서

| 차례 | 인자 | 예 |
| --- | --- | --- |
| 1 | 연결이나 트랜잭션. `Database` 타입은 둘 다 받고 `Transaction` 타입은 트랜잭션만 받습니다 | `database`, `transaction` |
| 2 | 오래 쓰는 객체. 여럿이면 하나씩 이어 적습니다 | `mailSender` |
| 끝 | 값. 대상의 ID, ID의 목록, 저장할 행이면 그대로, 그 밖에는 객체 하나입니다 | `id`, `params` |

`database`까지 세어 인자가 넷이 되면 오래 쓰는 객체를 객체 하나로 묶습니다.
이름 붙인 객체의 기준은 typescript 3.2를 따릅니다.

## 시각과 난수

| 대상 | 기준 |
| --- | --- |
| 지금 시각 | route와 타이머가 읽어 `params.now`로 넘깁니다. 한 요청의 모든 기록이 같은 시각입니다 |
| 저장하는 시각 | `now`를 씁니다. DB의 `now()`와 열의 기본값에 맡기지 않습니다 |
| 시각과 비교하는 조건 | 계산한 시각을 query에 값으로 넘깁니다 |
| 오래 쓰는 객체 안의 시각 | 시각을 돌려주는 함수를 만들 때 받습니다 |
| 새 ID, 토큰, 쿠폰 코드 | service가 만들어 넘깁니다. 이어지는 번호처럼 DB만 아는 값은 열의 기본값이 만듭니다 |
| 난수가 결과에 섞이는 계산(비밀번호 해시) | function이 아니라 service입니다 |

**Incorrect 1 (값이 앞에 있고 시각을 안에서 읽습니다):**

```ts
// src/module/coupon/_service/end-coupon.ts
export const endCoupon = async (code: string, database: Database) => {
	const coupon = await saveCouponExpiry(database, {code, expiresAt: dayjs().toDate()});
	if (coupon === undefined) return {status: "no_coupon"} as const;

	return {status: "ended"} as const;
};
```

**Correct 1 (`database`가 앞이고 시각은 `params`로 받습니다):**

```ts
// src/module/coupon/_service/end-coupon.ts
import {saveCouponExpiry} from "@/module/coupon/_query/save-coupon-expiry";

import type {Database} from "@/database/database";

interface EndCouponParams {
	code: string;
	now: Date;
}

export const endCoupon = async (database: Database, params: EndCouponParams) => {
	const coupon = await saveCouponExpiry(database, {code: params.code, expiresAt: params.now});
	if (coupon === undefined) return {status: "no_coupon"} as const;

	return {status: "ended"} as const;
};
```

**Incorrect 2 (query가 DB의 시계로 기간을 정해서 테스트가 시각을 고정하지 못합니다):**

```ts
// src/module/order/_query/count-recent-orders.ts
export const countRecentOrders = (database: Database, owner: string) =>
	database.$count(
		orderTable,
		and(eq(orderTable.owner, owner), sql`${orderTable.placedAt} >= now() - interval '1 day'`),
	);
```

**Correct 2 (기간의 시작을 값으로 받습니다):**

```ts
// src/module/order/_query/count-recent-orders.ts
import {and, eq, gte} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";

interface CountRecentOrdersParams {
	owner: string;
	since: Date;
}

export const countRecentOrders = (database: Database, params: CountRecentOrdersParams) =>
	database.$count(
		orderTable,
		and(eq(orderTable.owner, params.owner), gte(orderTable.placedAt, params.since)),
	);
```
