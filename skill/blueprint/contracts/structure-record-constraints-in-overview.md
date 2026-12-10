# Record Constraints in Overview

**Impact: MEDIUM (구현하는 사람마다 데이터 규모와 지원 환경을 다르게 가정하는 일을 막습니다)**

설계가 전제하는 비기능 제약은 개요 문서의 `Constraints` 절에 한 번만 적습니다.
화면 설계서는 이 절로 링크만 겁니다.
수치는 화면 설계서에 다시 적지 않습니다.
제약을 적지 않으면 구현하는 사람마다 다른 데이터 규모와 지원 환경을 가정하기 때문입니다.

### 구성

| 칸 | 쓰는 법 |
| --- | --- |
| `Item` | 제약의 종류. `Data volume`, `Browsers`, `Widths`, `Performance`, `Security` |
| `Constraint` | 수치와 대상. 브라우저는 이름과 버전 |
| `Affects` | 제약이 걸리는 화면 설계서 링크. 모든 화면에 걸리면 `모든 화면` |
| `Source` | 근거 자료와 판. `writing-cite-at-the-end-and-link-figma-nodes`의 표기 |

### 판단 기준

| 제약 | 처리 |
| --- | --- |
| 두 화면 이상이 전제하는 데이터 규모, 지원 환경, 성능 목표 | 개요 문서 `Constraints`의 행 |
| 한 화면에만 해당하는 규모나 성능 | 그 화면 설계서의 구역 절 |
| 역할에 따라 달라지는 화면 표시. 열람자에게 고객명을 가림 | `Constraints`에 적지 않고 화면 설계서의 `Permissions` |
| 역할과 무관한 보안 조건. 카드 번호를 어느 화면에도 싣지 않음 | `Constraints`의 `Security` 행 |
| 세션, 토큰처럼 앱 전체 약속 | 개요 문서의 `Routes`. `Security`에 되풀이하지 않음 |

### 유의 사항

- `Constraint` 칸에는 수치와 대상을 적습니다.
- `빠르게`, `최신`처럼 잴 수 없는 말은 쓰지 않습니다.
- `Security`는 화면에 드러나는 조건만 적습니다.
- 서버 전체의 보안 설계는 설계 문서의 범위 밖입니다.
- 근거 자료에 없는 수치는 지어내지 않습니다.
- 그런 수치는 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-tabulate-permissions-by-role`: 역할에 따라 달라지는 화면 표시
- `structure-record-responsive-behavior-by-width`: 지원 폭 안에서 구역이 바뀌는 조건과 모양
- `structure-write-overview-as-the-project-map`: `Constraints` 절이 들어가는 개요 문서

참고: [Design Docs at Google: 교차 관심사](https://www.industrialempathy.com/posts/design-docs-at-google/).

**Incorrect 1 (구역 절에 `빠르게`, `최신 버전`처럼 잴 수 없는 말을 적어 규모와 지원 환경을 구현하는 쪽이 가정합니다):**

```markdown
## Orders table

서버 정렬과 페이지. 행 어디를 눌러도 주문 상세.

- 주문이 많아도 빠르게
- 브라우저는 최신 버전 지원
```

**Correct 1 (개요 문서에 수치와 출처로 제약을 적고 화면 설계서는 링크만 겁니다):**

```markdown
## Constraints

설계가 전제하는 제약. 수치와 대상으로 적음.

| Item | Constraint | Affects | Source |
| --- | --- | --- | --- |
| Data volume | 주문 20만 건. 목록은 서버 정렬과 서버 페이지만 | [Orders list](screen/orders.md) | 전달문 10-01 |
| Browsers | Chrome 120 이상, Edge 120 이상, Safari 17 이상 | 모든 화면 | 전달문 10-01 |
| Widths | 1024px 이상만 지원 | 모든 화면 | 전달문 10-01 |
| Performance | 목록 첫 표시 p95 1초 이내. 한 페이지 20건 기준 | [Orders list](screen/orders.md) | 전달문 10-01 |
| Security | 카드 번호는 어느 화면에도 싣지 않음. 결제 수단은 끝 네 자리만 | 모든 화면 | spec 10-01 |
```

> 나머지 예시와 예외는 [full rule](../rules/03-12-structure-record-constraints-in-overview.md)에 있습니다.
