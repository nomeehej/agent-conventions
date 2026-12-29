# Keep Glossary and Lifecycles in the Project File

**Impact: MEDIUM (같은 도메인 말이 파일마다 다르게 정의되는 일과 엔티티의 상태 전이가 화면 설계서마다 다르게 적히는 일을 막습니다)**

도메인 말의 뜻은 `project.md` `Domain`의 `Glossary`에, 엔티티의 상태와 전이는 `Lifecycle`에 한 번만 적습니다.
화면 설계서는 `관련 정의` 목록에서 `[project.md Lifecycle](project.md#lifecycle)`처럼 가리키기만 합니다.
용어는 화면 설계서에서 다시 정의하지 않습니다.
말의 뜻이 한곳에 있어야 사람과 코드를 같은 말로 부를 수 있기 때문입니다.

### 구성

| 중분류 | 내용 |
| --- | --- |
| `Glossary` | `용어` 표 용어, 뜻, 코드. 용어는 화면과 대화에서 쓰는 말, 코드는 코드 이름 |
| `Lifecycle` | 엔티티마다 상태 표와 상태 전이 표. 예: `쿠폰 상태`, `쿠폰 상태 전이` |

| 표 | 칸 |
| --- | --- |
| 상태 표 | 상태, 코드, 비고. 코드는 서버가 주는 상태 값 |
| 상태 전이 표 | 이전 상태, 다음 상태, 계기, 주체, 출처 |

상태 그림은 그리지 않고 두 표로만 적습니다.

### 판단 기준

| 적으려는 내용 | 처리 |
| --- | --- |
| 화면 설계서에서 쓰는 도메인 말 | 처음 쓰는 중분류의 `관련 정의`에서 `Glossary`를 가리킴. 뜻은 다시 적지 않음 |
| 서버가 가진 엔티티의 상태와 전이 | `Lifecycle` |
| 화면이 가진 UI 상태 키. 정렬, 조건, 페이지 | 화면 설계서의 `State`. `Lifecycle`에 두지 않음 |

### 유의 사항

- 상태 전이 표는 상태 사이의 전이마다 한 행입니다.
- 이전 상태와 다음 상태 칸은 상태 표의 코드 값입니다.
- 엔티티를 만드는 전이는 이전 상태를 `-`로 둡니다.
- 더 바뀌지 않는 최종 상태는 상태 표의 비고에 `최종 상태`로 적습니다.
- 계기는 `일시 중지`, `기간 종료`처럼 짧은 명사구입니다.
- 주체는 `Roles`의 코드나 `시스템`입니다.
- 출처에는 근거 자료와 판을 적습니다.
- 근거 자료가 정하지 않은 상태나 전이는 표에 넣지 않고 `project.md`의 `Questions`에 질의 카드로 남깁니다.
- 그 질의에 Fallback이 있으면 Fallback 선택지대로 행을 두고 값 뒤에 `Fallback [id](#id)`를 붙입니다.
- 화면의 조건 값이 엔티티 상태이면 `State`는 값을 다시 나열하지 않고 `Lifecycle`을 가리킵니다.

### 관련 규칙

- `writing-link-section-names-and-keep-node-ids`: 출처 칸과 다른 파일의 절을 가리키는 꼴
- `question-filter-what-needs-another-person`: 근거 자료가 정하지 않은 전이를 질의로 남기는 기준
- `structure-write-the-project-file-as-the-project-map`: 두 중분류가 들어가는 프로젝트 설계서

참고: [Martin Fowler: Ubiquitous Language](https://martinfowler.com/bliki/UbiquitousLanguage.html).

**Incorrect 1 (화면 설계서의 `State`에 용어 뜻과 상태 전이를 다시 적어 프로젝트 설계서와 달라질 수 있습니다):**

```markdown
### State

**주소 상태 키**

| 키 | 기본값 | 변경 동작 |
| --- | --- | --- |
| `status` | 없음 = 전체 | 조회, 초기화 |

**쿠폰 상태**

- 쿠폰 = 주문 금액을 깎아 주는 발급 단위
- 상태 = 초안, 진행 중, 일시 중지, 만료
- 진행 중 쿠폰은 일시 중지하면 일시 중지, 사용 기간이 끝나면 만료
```

**Correct 1 (용어와 상태 전이는 프로젝트 설계서에 한 번 적고 화면 설계서에서는 가리키기만 합니다):**

```markdown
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
```

> 나머지 예시와 예외는 [full rule](../rules/03-11-structure-keep-glossary-and-lifecycles-in-the-project-file.md)에 있습니다.
