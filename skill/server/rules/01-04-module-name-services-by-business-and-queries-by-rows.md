---
layer: brief
---

# 업무의 말로 짓는 service와 행의 말로 짓는 query

service는 업무의 말(`placeOrder`, 읽기만 하면 `read`), query는 행의 말(`find`, `load`, `save`, `remove`, `lock`, `has`,
`count`, `sum`)로 이름을 지어 두 층의 이름이 겹치지 않게 합니다.
`update`, `handle`, `process`, `ById`는 쓰지 않고, 행의 뜻을 바꾸는 조건(`loadUnsentRefunds`)은 이름에 넣습니다.

주문을 취소하는 함수가 둘일 때 `cancelOrder`는 규칙을 지키고 `saveOrderCancellation`은 행만 바꿉니다.

## 층별 동사

| 층 | 동사 | 예 |
| --- | --- | --- |
| service, 상태를 바꾸거나 바깥과 말함 | 업무에서 부르는 동사 | `placeOrder`, `cancelOrder`, `sendOrderMail` |
| service, 읽기만 함 | `read` | `readOrder`, `readOrders` |
| service, 오래 쓰는 객체를 만듦 | `create` | `createMailSender` |
| query, 행 하나 또는 없음 | `find` | `findOrder` |
| query, 행 여럿 | `load` | `loadOrders` |
| query, 있는지, 개수, 합계 | `has`, `count`, `sum` | `hasOpenOrder`, `countRecentOrders`, `sumSales` |
| query, 넣거나 고침 | `save` | `saveOrder`, `saveOrderCancellation` |
| query, 지움 | `remove` | `removeRestockAlerts` |
| query, 잠그고 읽음 | `lock` | `lockOrder`, 여럿이면 `lockStocks` |

function과 `http`의 동사는 typescript 3.9를 따릅니다.
필드를 옮기거나 모아서 객체를 만들면 `build`, 셈하면 `calculate`, 되는지 보면 `validate`나 `can`입니다.
`to`는 단위나 타입만 바꾸는 function에 씁니다.
이 표는 그 규칙의 표에 서버의 두 층을 더한 것입니다.
두 층에서는 같은 동사도 이 표의 뜻으로 씁니다.

## 유의 사항

- service 이름에 query의 동사를 쓰지 않습니다. `saveOrder`가 두 층에 있으면 부르는 쪽이 규칙을 건너뛸 수 있습니다.
- `update`, `handle`, `process`는 service와 query에 쓰지 않습니다. 무엇이 바뀌는지 말하지 않습니다.
- 찾는 데 쓰는 ID는 이름에 넣지 않습니다. `findOrderById`가 아니라 `findOrder`입니다.
  행의 뜻을 바꾸는 조건은 넣습니다. `loadUnsentRefunds`입니다.

**Incorrect 1 (service와 query의 이름이 같은 말을 써서 어느 쪽이 규칙을 지키는지 모릅니다):**

```text
src/module/order/
├── _service/
│   ├── save-order.ts          saveOrder          재고를 확인하고 주문을 받음
│   └── update-order.ts        updateOrder        주문을 취소함
└── _query/
    ├── save-order.ts          saveOrder          주문 행을 넣음
    └── cancel-order.ts        cancelOrder        주문 행의 상태를 바꿈
```

**Correct 1 (service는 업무의 말, query는 행의 말로 이름이 갈립니다):**

```text
src/module/order/
├── _service/
│   ├── place-order.ts              placeOrder             재고를 확인하고 주문을 받음
│   └── cancel-order.ts             cancelOrder            기한을 확인하고 주문을 취소함
└── _query/
    ├── save-order.ts               saveOrder              주문 행을 넣음
    └── save-order-cancellation.ts  saveOrderCancellation  주문 행의 상태를 바꿈
```
