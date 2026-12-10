# Keep Glossary and Lifecycles in Overview

**Impact: MEDIUM (같은 도메인 말이 문서마다 다르게 정의되는 일과 엔티티의 상태 전이가 화면 설계서마다 다르게 적히는 일을 막습니다)**

도메인 말의 뜻은 개요 문서의 `Glossary`에, 엔티티의 상태 전이는 `Lifecycle`에 한 번만 적습니다.
화면 설계서는 이 두 절로 링크만 겁니다.
용어는 화면 설계서에서 다시 정의하지 않습니다.
말의 뜻이 한곳에 있어야 사람과 코드를 같은 말로 부를 수 있기 때문입니다.

### 구성

| 절 | 내용 |
| --- | --- |
| `Glossary` | 표 `Term`, `Meaning`, `Code`. `Term`은 화면과 대화에서 쓰는 말, `Code`는 코드 이름 |
| `Lifecycle` | `stateDiagram-v2` 하나와 전이 표 `From`, `To`, `Trigger`, `Who`, `Source`. 엔티티가 둘 이상일 때만 엔티티마다 `###` 소제목 하나 |

### 판단 기준

| 적으려는 내용 | 처리 |
| --- | --- |
| 화면 설계서에서 쓰는 도메인 말 | 처음 쓰는 곳에서 `Glossary`로 링크. 뜻은 다시 적지 않음 |
| 서버가 가진 엔티티의 상태와 전이 | `Lifecycle` |
| 화면이 가진 UI 상태 키. 정렬, 조건, 페이지 | 화면 설계서의 `State` 절. `Lifecycle`에 두지 않음 |

### 유의 사항

- 전이 표는 상태 사이 화살표마다 한 줄입니다.
- 시작과 끝을 잇는 `[*]` 화살표는 줄로 적지 않습니다.
- `From`, `To`는 도식의 상태 id와 같은 코드 값입니다.
- `Trigger`는 화살표 라벨과 같은 한 낱말입니다.
- `Who`는 `Roles`의 `Code`나 `시스템`입니다.
- `Source`에는 근거 자료와 판을 적습니다.
- 근거 자료가 아직 정하지 않은 상태나 전이는 도식에서 빼고, 질의 링크와 함께 `Lifecycle` 아래에 한 줄로 적습니다.
- 화면의 조건 값이 엔티티 상태이면 `State` 절은 값을 다시 나열하지 않고 `Lifecycle`로 링크합니다.

### 관련 규칙

- `writing-draw-flows-with-mermaid-and-trees-as-text`: 상태 전이를 `stateDiagram-v2`로 그리는 법과 선 라벨
- `writing-cite-at-the-end-and-link-figma-nodes`: `Source` 칸의 출처 표기
- `question-filter-what-needs-another-person`: 근거 자료가 정하지 않은 전이를 질의로 남기는 기준
- `structure-write-overview-as-the-project-map`: 두 절이 들어가는 개요 문서

참고: [Martin Fowler: Ubiquitous Language](https://martinfowler.com/bliki/UbiquitousLanguage.html),
[Mermaid 문서: 상태 다이어그램](https://mermaid.js.org/syntax/stateDiagram.html).

**Incorrect 1 (화면 설계서의 `State` 절에 용어 뜻과 상태 전이를 다시 적어 개요 문서와 달라질 수 있습니다):**

```markdown
## State

| Key | Default | Changed by |
| --- | --- | --- |
| `status` | 없음 = 전체 | 적용, 초기화 |

- 주문 = 고객이 한 번에 결제하는 상품 묶음
- 주문 상태 = 결제 대기, 결제 완료, 배송 중, 완료, 취소. 결제 대기 주문은 결제가 승인되면 결제 완료
```

**Correct 1 (개요 문서가 용어집과 상태 전이를 한 번 정하고 화면 설계서는 링크만 겁니다):**

````markdown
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
````

> 나머지 예시와 예외는 [full rule](../rules/03-11-structure-keep-glossary-and-lifecycles-in-overview.md)에 있습니다.
