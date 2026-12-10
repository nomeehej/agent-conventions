## Permissions

열람자만 고객명을 가리고 상세로 가지 못함. 역할 정의 = [Roles](../overview.md#roles)

| Role | Sees | Can do |
| --- | --- | --- |
| `admin`, `operator` | 주문 표 11열 | 조회, 상세 이동 |
| `viewer` | 주문 표 11열 중 고객명은 `***` | 조회 |

| Region | Who | Without permission |
| --- | --- | --- |
| [Orders table](#orders-table) | 역할 없음 | 표 자리에 안내. 조회 호출 없음<br>주문을 볼 권한이 없습니다. |
| [Orders table](#orders-table) | `viewer` | 행 누름 = 이동 없음 |
| [Condition popover](#condition-popover) | 역할 없음 | 숨김 |
