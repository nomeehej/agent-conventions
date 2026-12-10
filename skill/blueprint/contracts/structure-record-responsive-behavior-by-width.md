# Record Responsive Behavior by Width

**Impact: MEDIUM (폭에 따라 구역이 어떻게 바뀌는지 구현하는 쪽이 추측하는 일을 막습니다)**

화면 설계서는 폭에 따라 구역이 바뀔 때만 `Screen` 장에 `Responsive` 절을 둡니다.
지원 폭은 개요 문서의 `Constraints`에 적습니다.
`Responsive`는 그 지원 폭 안에서만 적습니다.
폭마다 구역이 어떻게 바뀌는지 적지 않으면 구현하는 쪽이 경계와 모양을 추측하기 때문입니다.

### 구성

| 칸 | 쓰는 법 |
| --- | --- |
| `Width` | 구역이 같은 모양인 폭 범위. `1280px 이상`, `1024px 이상 1280px 미만`처럼 범위로 적음 |
| `Region` | 바뀌는 구역 링크 |
| `Change` | 그 폭에서 달라지는 열, 배치, 동작. 숨기는 열은 이름으로 적음 |

### 판단 기준

| 상황 | 처리 |
| --- | --- |
| 지원하는 모든 폭에서 구역이 같음 | `Responsive` 절을 두지 않음 |
| 폭에 따라 구역의 열, 배치, 동작이 달라짐 | `Responsive` 표에 폭 범위마다 바뀌는 구역별 한 행 |

### 유의 사항

- `Width`는 기기 이름이 아니라 폭 범위입니다.
- 범위끼리 겹치지 않습니다.
- 범위가 지원 폭 전체를 덮습니다.
- 숨기는 열이나 접는 구역은 이름으로 적습니다.
- 숨긴 값을 볼 수 있는 곳도 함께 적습니다.
- 근거 자료에 없는 폭 경계는 지어내지 않습니다.
- 그런 경계는 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-record-constraints-in-overview`: 지원 폭을 적는 `Constraints`
- `structure-order-screen-docs-for-two-readers`: `Responsive`를 `Screen` 장에 두는 기준

참고: [MDN: 반응형](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design).

**Incorrect 1 (구역 절에 `좁은 화면에서도 잘 보이게`만 적어 폭 경계와 바뀌는 열을 구현하는 쪽이 추측합니다):**

```markdown
## Orders table

서버 정렬과 페이지. 행 어디를 눌러도 주문 상세.

- 좁은 화면에서도 잘 보이게
```

**Correct 1 (폭 범위마다 바뀌는 구역과 숨기는 열의 이름을 표로 적습니다):**

```markdown
## Responsive

1280px 아래에서 표만 열이 줄어듦. 지원 폭 = [Constraints](../overview.md#constraints)

| Width | Region | Change |
| --- | --- | --- |
| 1280px 이상 | [Orders table](#orders-table) | 11열 전부 |
| 1024px 이상 1280px 미만 | [Orders table](#orders-table) | 배송지, 메모 열 숨김. 숨긴 값은 주문 상세에서 봄 |
```

> 나머지 예시와 예외는 [full rule](../rules/03-13-structure-record-responsive-behavior-by-width.md)에 있습니다.
