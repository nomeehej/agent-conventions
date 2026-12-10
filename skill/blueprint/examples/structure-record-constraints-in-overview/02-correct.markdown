## Constraints

설계가 전제하는 제약. 수치와 대상으로 적음.

| Item | Constraint | Affects | Source |
| --- | --- | --- | --- |
| Data volume | 주문 20만 건. 목록은 서버 정렬과 서버 페이지만 | [Orders list](screen/orders.md) | 전달문 10-01 |
| Browsers | Chrome 120 이상, Edge 120 이상, Safari 17 이상 | 모든 화면 | 전달문 10-01 |
| Widths | 1024px 이상만 지원 | 모든 화면 | 전달문 10-01 |
| Performance | 목록 첫 표시 p95 1초 이내. 한 페이지 20건 기준 | [Orders list](screen/orders.md) | 전달문 10-01 |
| Security | 카드 번호는 어느 화면에도 싣지 않음. 결제 수단은 끝 네 자리만 | 모든 화면 | spec 10-01 |
