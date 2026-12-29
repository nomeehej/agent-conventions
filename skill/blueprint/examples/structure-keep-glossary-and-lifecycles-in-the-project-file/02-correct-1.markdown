### Glossary

**용어**

| 용어 | 뜻 | 코드 |
| --- | --- | --- |
| 쿠폰 | 주문 금액을 깎아 주는 발급 단위 | `Coupon` |
| 총 발급 수량 | 쿠폰 하나로 발급할 수 있는 최대 수 | `quantity` |
| 사용 수 | 주문에 쓰인 수 | `usedCount` |
| 쿠폰 상태 | 쿠폰의 진행 단계. 전이는 [Lifecycle](#lifecycle) | `CouponStatus` |

### Lifecycle

**쿠폰 상태**

| 상태 | 코드 | 비고 |
| --- | --- | --- |
| 초안 | `draft` | 초안 저장 후 시작 전 |
| 진행 중 | `active` | 사용 기간 안이고 사용 가능 |
| 일시 중지 | `paused` | 사용 기간 안이지만 사용 불가 |
| 만료 | `expired` | 사용 기간 종료. 최종 상태 |

**쿠폰 상태 전이**

| 이전 상태 | 다음 상태 | 계기 | 주체 | 출처 |
| --- | --- | --- | --- | --- |
| - | `draft` | 초안 저장 | `admin` | 전달문 12-01 |
| - | `active` | 등록 | `admin` | 전달문 12-01 |
| `draft` | `active` | 시작 | `admin` | 전달문 12-01 |
| `active` | `paused` | 일시 중지 | `admin`, `operator` | Figma 12-08 |
| `paused` | `active` | 재개 | `admin`, `operator` | Figma 12-08 |
| `active` | `expired` | 기간 종료 | 시스템 | spec 12-01 |
| `paused` | `expired` | 기간 종료 | 시스템 | spec 12-01 |
