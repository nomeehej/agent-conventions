---
title: Tabulate Permissions by Role
titleKo: 역할별 권한 표
impact: HIGH
impactDescription: 역할 이름이 파일마다 달라지는 일과 권한 없는 사용자에게 보일 화면이 정해지지 않은 채 구현되는 일을 막습니다
appliesWhen:
  - 설계서에 역할이나 권한에 따라 달라지는 화면 동작을 적을 때
  - 권한이 없는 사용자에게 보일 화면을 정할 때
reviewWith: structure-map-error-codes-to-reactions-and-copy
tags: structure, permissions, roles
---

## Tabulate Permissions by Role

**Impact: HIGH (역할 이름이 파일마다 달라지는 일과 권한 없는 사용자에게 보일 화면이 정해지지 않은 채 구현되는 일을 막습니다)**

프로젝트의 역할은 `project.md`의 `Domain` 중분류 `Roles`에 한 번만 정합니다.
화면 설계서는 역할 둘 이상이 화면을 다르게 볼 때 `Screen`에 `Permissions` 중분류를 두고 역할별 권한을 표로 적습니다.
역할 이름을 화면마다 새로 쓰면 같은 역할이 파일마다 다른 이름으로 적히기 때문입니다.

### 구성

| 위치 | 내용 |
| --- | --- |
| `project.md` `Roles`의 `역할` | 표 역할, 담당 업무, 코드. 역할 이름과 코드 이름은 여기서만 정함 |
| `Permissions`의 `관련 정의` | `- 역할의 정의: [project.md Roles](project.md#roles)` |
| `Permissions`의 `역할별 화면` | 표 역할, 표시 항목, 가능 동작. 역할 칸은 `Roles`의 코드 그대로. 권한이 같은 역할은 한 행에 쉼표로 이음 |
| `Permissions`의 `권한 미보유 시 화면` | 표 구역, 대상, 화면, 화면 문구. 대상은 `Roles`의 코드나 `역할 없음`. 권한이 없는 쪽마다 한 행 |

### 유의 사항

- 표시 항목과 가능 동작에는 역할마다 다른 내용만 적습니다.
- 모든 역할이 같은 내용은 구역 중분류에 둡니다.
- 권한은 서버가 요청마다 검사합니다.
- 화면 숨김은 서버 검사를 대신하지 않으므로 `Errors`에 403 행을 둡니다.
- 화면 설계서에서 새 역할을 만들지 않습니다.
- 역할이 필요하면 `Roles`에 먼저 더합니다.
- 근거 자료에 없는 역할이나 권한은 지어내지 않습니다.
- 그런 내용은 `question-filter-what-needs-another-person`에 따라 질의로 남깁니다.

### 관련 규칙

- `structure-write-the-project-file-as-the-project-map`: `Roles`가 들어가는 프로젝트 설계서
- `structure-order-screen-docs-for-two-readers`: `Permissions`를 `Screen`에 두는 기준

참고: [OWASP: 권한 검사 지침](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

**Incorrect 1 (역할을 규칙 표 칸마다 다른 이름으로 풀어 쓰고 권한 없는 화면은 적지 않습니다):**

<<< ../examples/structure-tabulate-permissions-by-role/01-incorrect.markdown [coupon-list.md]

**Correct 1 (프로젝트 설계서에 역할을 한 번 정하고 화면 설계서는 코드 이름으로 역할별 화면과 권한 미보유 시 화면을 표로 적습니다):**

<<< ../examples/structure-tabulate-permissions-by-role/02-correct-1.markdown [project.md]

<<< ../examples/structure-tabulate-permissions-by-role/02-correct-2.markdown [coupon-list.md]
