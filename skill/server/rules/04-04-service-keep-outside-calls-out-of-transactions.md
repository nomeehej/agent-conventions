---
layer: full
readWhen: 바깥 호출이 빠지거나 겹치면 안 되거나 결과를 저장할 때
---

# 트랜잭션 밖에 두는 바깥 호출

메일, 파일, 결제 같은 바깥 호출은 트랜잭션 콜백에 두지 않고 기다리는 시간의 한도를 둡니다.
빠져도 되는 알림은 커밋 뒤에 불러 실패를 기록만 하고, 빠지면 안 되는 일은 할 일의 행을 같은 트랜잭션에 저장해 타이머가
보냅니다.
결과가 있어야 저장하면 먼저 부른 뒤 잠근 행으로 다시 판단하되, 남으면 안 되는 호출(결제 승인)은 대기로 저장하고 부른 뒤
결과를 저장합니다.

바깥 호출은 되돌릴 수 없고, 답이 늦으면 그동안 잠근 행을 다른 요청이 기다립니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"그 결과가 있어야<br>저장하는가?"} -- 예 --> q2{"저장하지 못하고<br>남아도 되는가?"} -- 예 --> r1("먼저 부르고<br>저장")
	q1 -- 아니요 --> q3{"빠져도<br>되는가?"} -- 예 --> r2("커밋한 뒤에<br>부름")
	q2 -- 아니요 --> r4("대기로 저장하고 부른 뒤<br>결과를 저장")
	q3 -- 아니요 --> r3("할 일을 행으로<br>함께 저장")
```

| 자리 | 쓰는 때 | 중간에 끊기면 |
| --- | --- | --- |
| 먼저 부르고 저장 | 파일을 저장하고 그 키를 행에 적음 | 가리키는 행이 없는 파일이 남습니다. 타이머가 지웁니다 |
| 커밋한 뒤에 부름 | 주문 접수 메일처럼 빠져도 되는 알림 | 알림 하나가 빠집니다 |
| 할 일을 행으로 함께 저장 | 환불, 다른 시스템에 꼭 알릴 변경 | 타이머가 그 행을 다시 읽어 보냅니다 |
| 대기로 저장하고 부른 뒤 결과를 저장 | 결제 승인처럼 결과가 다음 상태를 정함 | 대기인 행이 남습니다. 타이머가 결과를 물어 맺습니다 |

## 자리마다 지킬 것

| 자리 | 지킬 것 |
| --- | --- |
| 먼저 부르고 저장 | 부르기 전에 되는지 판단하고, 트랜잭션 안에서 잠근 행으로 다시 판단합니다 |
| 커밋한 뒤에 부름 | 실패를 잡아 기록하고 응답은 성공으로 둡니다. 저장은 이미 끝났습니다 |
| 할 일을 행으로 함께 저장 | 보낸 뒤에 보냈다고 적습니다. 같은 일이 두 번 나갈 수 있으므로 받는 쪽이 알아볼 ID를 함께 보냅니다 |
| 대기로 저장하고 부른 뒤 결과를 저장 | 트랜잭션 둘로 나눕니다. 다시 물을 때 쓸 ID를 부르기 전에 저장합니다 |

바깥 호출에는 기다리는 시간의 한도를 둡니다.

참고: [microservices.io: 트랜잭션 아웃박스](https://microservices.io/patterns/data/transactional-outbox.html).

**Incorrect 1 (파일을 올리는 동안 주문 행을 잠그고 있습니다):**

```ts
// src/module/order/_service/attach-order-receipt.ts
export const attachOrderReceipt = (database: Database, fileStore: FileStore, params: AttachOrderReceiptParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;

		const attachment = validateOrderReceipt(order, params.actor);
		if (attachment.status !== "accepted") return attachment;

		const receiptKey = await fileStore.save(params.file);

		await saveOrderReceipt(transaction, {id: order.id, receiptKey});

		return {status: "attached"} as const;
	});
```

**Correct 1 (되는지 보고 파일을 올린 뒤 잠근 행으로 다시 판단합니다):**

```ts
// src/module/order/_service/attach-order-receipt.ts
import {validateOrderReceipt} from "@/module/order/_function/validate-order-receipt";
import {findOrder} from "@/module/order/_query/find-order";
import {lockOrder} from "@/module/order/_query/lock-order";
import {saveOrderReceipt} from "@/module/order/_query/save-order-receipt";

import type {Database} from "@/database/database";
import type {FileStore} from "@/module/file/_type/file-store";
import type {Actor} from "@/module/session/_type/actor";

interface AttachOrderReceiptParams {
	id: string;
	file: Blob;
	actor: Actor;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 영수증 첨부
//
// @desc     영수증 파일을 저장한 후 주문에 첨부하며, 처리 결과를 반환합니다.
// @caution  파일을 저장하는 동안 주문의 상태가 변경될 수 있으므로, 잠금을 획득한 후 다시 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const attachOrderReceipt = async (database: Database, fileStore: FileStore, params: AttachOrderReceiptParams) => {
	const found = await findOrder(database, params.id);
	if (found === undefined) return {status: "no_order"} as const;

	const upload = validateOrderReceipt(found, params.actor);
	if (upload.status !== "accepted") return upload;

	const receiptKey = await fileStore.save(params.file);

	return database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;

		const attachment = validateOrderReceipt(order, params.actor);
		if (attachment.status !== "accepted") return attachment;

		await saveOrderReceipt(transaction, {id: order.id, receiptKey});

		return {status: "attached"} as const;
	});
};
```

**Incorrect 2 (커밋한 뒤에 환불을 불러서 그 사이에 서버가 멈추면 환불이 사라집니다):**

```ts
// src/module/order/_service/refund-order.ts
export const refundOrder = async (database: Database, paymentClient: PaymentClient, params: RefundOrderParams) => {
	const result = await database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;
		if (order.status !== "paid") return {status: "not_paid"} as const;

		await saveOrderCancellation(transaction, {id: order.id, canceledAt: params.now});
		await saveStockChange(transaction, {productId: order.productId, change: order.quantity});

		return {status: "refunded", amount: order.total} as const;
	});

	if (result.status === "refunded") await paymentClient.refund({orderId: params.id, amount: result.amount});

	return result;
};
```

**Correct 2 (환불할 일을 같은 트랜잭션에 저장하고 타이머가 보냅니다):**

```ts
// src/module/order/_service/refund-order.ts
import {lockOrder} from "@/module/order/_query/lock-order";
import {saveOrderCancellation} from "@/module/order/_query/save-order-cancellation";
import {saveRefund} from "@/module/refund/_query/save-refund";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";

import type {Database} from "@/database/database";

interface RefundOrderParams {
	id: string;
	now: Date;
}

export const refundOrder = (database: Database, params: RefundOrderParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;
		if (order.status !== "paid") return {status: "not_paid"} as const;

		await saveOrderCancellation(transaction, {id: order.id, canceledAt: params.now});
		await saveStockChange(transaction, {productId: order.productId, change: order.quantity});
		await saveRefund(transaction, {orderId: order.id, amount: order.total, requestedAt: params.now});

		return {status: "refund_requested"} as const;
	});
```

```ts
// src/module/refund/_service/send-refunds.ts
import {logError} from "@/module/log/_service/log-error";
import {loadUnsentRefunds} from "@/module/refund/_query/load-unsent-refunds";
import {saveRefundSent} from "@/module/refund/_query/save-refund-sent";

import type {Database} from "@/database/database";
import type {PaymentClient} from "@/module/payment/_type/payment-client";

interface SendRefundsParams {
	now: Date;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 환불 요청 전송
//
// @desc        전송되지 않은 환불을 결제 회사에 차례로 요청하며, 요청한 시각을 저장합니다.
// @constraint  결제 회사의 API는 orderId가 같은 환불을 한 번만 처리합니다.
// @constraint  요청에 실패한 환불이 있는 경우에도 나머지를 계속 요청하며, 실패한 환불은 다음 실행에서 다시 요청합니다.
// @caution     요청한 후 시각을 저장하기 전에 서버가 종료된 경우, 같은 환불이 다시 요청됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const sendRefunds = async (database: Database, paymentClient: PaymentClient, params: SendRefundsParams) => {
	for (const refund of await loadUnsentRefunds(database)) {
		try {
			await paymentClient.refund({orderId: refund.orderId, amount: refund.amount});
			await saveRefundSent(database, {orderId: refund.orderId, sentAt: params.now});
		} catch (error) {
			logError({place: "send-refunds", error});
		}
	}
};
```

**Correct (커밋한 뒤의 알림은 실패를 기록하고 이어 갑니다):**

```ts
// src/module/order/_service/send-order-mail.ts
import {logError} from "@/module/log/_service/log-error";

import type {Mail, MailSender} from "@/module/mail/_type/mail-sender";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 메일 전송
//
// @desc        주문 메일을 전송하며, 실패한 경우 오류를 기록합니다.
// @constraint  주문이 저장된 후에 전송하므로, 전송에 실패한 경우에도 응답은 성공으로 처리됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const sendOrderMail = async (mailSender: MailSender, mail: Mail) => {
	try {
		await mailSender.send(mail);
	} catch (error) {
		logError({place: "send-order-mail", error});
	}
};
```
