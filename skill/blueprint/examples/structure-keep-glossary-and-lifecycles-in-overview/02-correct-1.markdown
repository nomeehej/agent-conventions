## Glossary

도메인 말의 뜻은 여기서만 정함. 화면 설계서는 링크만 걸음.

| Term | Meaning | Code |
| --- | --- | --- |
| 주문 | 고객이 한 번에 결제하는 상품 묶음 | `Order` |
| 주문 줄 | 주문에 담긴 상품 하나와 금액 | `OrderLine` |
| 주문 상태 | 주문이 어디까지 진행됐는지. 전이는 [Lifecycle](#lifecycle) | `OrderStatus` |

## Lifecycle

```mermaid
stateDiagram-v2
	state "결제 대기" as pending
	state "결제 완료" as paid
	state "배송 중" as shipped
	state "완료" as completed
	state "취소" as cancelled
	[*] --> pending
	pending --> paid: 결제
	pending --> cancelled: 취소
	paid --> shipped: 출고
	paid --> cancelled: 취소
	shipped --> completed: 도착
	completed --> [*]
	cancelled --> [*]
```

| From | To | Trigger | Who | Source |
| --- | --- | --- | --- | --- |
| `pending` | `paid` | 결제 | 시스템 | spec 10-01 |
| `pending` | `cancelled` | 취소 | `admin`, `operator` | 데모 09-30 |
| `paid` | `shipped` | 출고 | `operator` | 데모 09-30 |
| `paid` | `cancelled` | 취소 | `admin` | 데모 09-30 |
| `shipped` | `completed` | 도착 | 시스템 | spec 10-01 |

- `환불` = [Q1](screen/orders.md#q1)의 답이 올 때까지 도식에서 뺌
