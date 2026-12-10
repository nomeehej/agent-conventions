---
title: Tabulate Permissions by Role
titleKo: 역할별 권한 표
impact: HIGH
impactDescription: 역할 이름이 문서마다 달라지는 일과 권한 없는 사용자에게 보일 화면이 정해지지 않은 채 구현되는 일을 막습니다
appliesWhen:
  - 설계 문서에 역할이나 권한에 따라 달라지는 화면 동작을 적을 때
  - 권한이 없는 사용자에게 보일 화면을 정할 때
reviewWith: structure-map-error-codes-to-reactions-and-copy
tags: structure, permissions, roles
---

## Tabulate Permissions by Role

**Impact: HIGH (역할 이름이 문서마다 달라지는 일과 권한 없는 사용자에게 보일 화면이 정해지지 않은 채 구현되는 일을 막습니다)**

프로젝트의 역할은 개요 문서의 `Roles` 절에 한 번만 정합니다.
화면 설계서는 역할 둘 이상이 화면을 다르게 볼 때 `Screen` 장에 `Permissions` 절을 둡니다.
그 절에 역할별 권한을 표로 적습니다.
역할 이름을 화면마다 새로 쓰면 같은 역할이 문서마다 다른 이름으로 적히기 때문입니다.

### 구성

| 위치 | 내용 |
| --- | --- |
| 개요 문서 `Roles` | 표 `Role`, `Who`, `Code`. 역할 이름과 코드 이름은 여기서만 정함 |
| 화면 설계서 `Permissions`의 역할 표 | `Role`, `Sees`, `Can do`. `Role` 칸은 `Roles`의 `Code` 그대로. 권한이 같은 역할은 한 행에 쉼표로 이음 |
| 화면 설계서 `Permissions`의 권한 없음 표 | `Region`, `Who`, `Without permission`. `Who`는 `Roles`의 `Code`나 `역할 없음`. 권한이 없는 쪽마다 한 행. 화면에 보이는 모양과 글 원문 |

### 유의 사항

- `Sees`, `Can do`에는 역할마다 다른 내용만 적습니다.
- 모든 역할이 같은 내용은 구역 절에 둡니다.
- 권한은 서버가 요청마다 검사합니다.
- 화면 숨김은 서버 검사를 대신하지 않으므로 `Errors`에 403 행을 둡니다.
- 화면 설계서에서 새 역할을 만들지 않습니다.
- 역할이 필요하면 `Roles`에 먼저 더합니다.
- 근거 자료에 없는 역할이나 권한은 지어내지 않습니다.
- 그런 내용은 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-write-overview-as-the-project-map`: `Roles` 절이 들어가는 개요 문서
- `structure-order-screen-docs-for-two-readers`: `Permissions`를 `Screen` 장에 두는 기준

참고: [OWASP: 권한 검사 지침](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

**Incorrect 1 (역할을 규칙 표 칸마다 다른 이름으로 풀어 쓰고 권한 없는 화면은 적지 않습니다):**

<<< ../examples/structure-tabulate-permissions-by-role/01-incorrect.markdown

**Correct 1 (개요 문서에 역할을 한 번 정하고 화면 설계서는 코드 이름으로 역할별 권한과 권한 없음 화면을 표로 적습니다):**

<<< ../examples/structure-tabulate-permissions-by-role/02-correct-1.markdown [overview.md]

<<< ../examples/structure-tabulate-permissions-by-role/02-correct-2.markdown [screen/orders.md]
