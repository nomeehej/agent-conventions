---
title: Declare Access on Every Operation
titleKo: 모든 HTTP 계약에 적는 접근 범위
impact: CRITICAL
impactDescription: 권한을 빠뜨린 주소가 열린 채로 나가지 않습니다
appliesWhen:
  - HTTP 주소를 새로 만들거나 누가 부를 수 있는지 바꿀 때
  - 요청한 사람에 따라 보이거나 바꿀 수 있는 대상이 달라질 때
reviewWith: route-answer-errors-in-one-shape, layer-keep-judgments-in-pure-functions
tags: route, access, security
---

## Declare Access on Every Operation

**Impact: CRITICAL (권한을 빠뜨린 주소가 열린 채로 나가지 않습니다)**

HTTP 계약마다 누가 부를 수 있는지를 `access`에 적고 핸들러 앞에서 검사합니다.
누구나 부르는 주소도 `public`이라고 적습니다.
적지 않으면 컴파일이 멈추게 해서 빠뜨린 것과 일부러 연 것을 구분합니다.

### `access`의 값

| 값 | 부를 수 있는 사람 |
| --- | --- |
| `public` | 누구나. 서명을 service가 확인하는 웹훅도 여기에 적습니다 |
| `member` | 로그인한 사람 |
| `admin`처럼 제품이 정한 역할 | 그 역할과 그보다 넓은 역할 |

값마다 지나갈 수 있는 역할을 표로 적고, 표에 없으면 막습니다.
새 값을 더하면 표를 채울 때까지 컴파일이 멈추고, 새 역할은 표에 적기 전까지 아무 데도 들어가지 못합니다.

### 검사의 자리

| 물음 | 자리 | 예 |
| --- | --- | --- |
| 로그인했는가, 역할이 되는가 | 계약의 `access`와 middleware | 쿠폰은 관리자만 끝냄 |
| 이 대상을 바꿔도 되는가 | 대상을 읽은 service나 function | 자기 주문만 취소함 |
| 목록에서 무엇이 보이는가 | service가 정해 query의 조건으로 넘김 | 관리자가 아니면 자기 주문만 읽음 |

역할만으로 아는 것은 대상을 읽기 전에 막습니다.
대상을 봐야 아는 것은 잠그거나 읽은 뒤 같은 service에서 막습니다.

### 유의 사항

- 핸들러 안에서 역할을 비교하지 않습니다. 새 주소를 만들 때 그 줄을 빠뜨려도 아무것도 멈추지 않습니다.
- 계약은 `access`를 받는 `createApiRoute`로만 만들고 `openapi`로 연결합니다.
  계약 없이 `router.get(…)`으로 만든 주소는 검사가 없습니다. 둘 다 린트가 막습니다.
- 목록을 모두 읽은 뒤 거르지 않습니다. 개수와 쪽 번호가 어긋나고 보이면 안 되는 행이 메모리에 올라옵니다.
- 남의 대상에 403으로 답할지 없는 것처럼 404로 답할지는 프로젝트 계약(그 저장소의 규칙 문서)이 정합니다.
  정하지 않았으면 403입니다. 한 대상의 모든 주소가 같게 답합니다.
- 행 하나의 판단(`canViewOrder`)과 목록의 조건은 같은 규칙입니다. 하나를 고치면 같은 변경에서 다른 하나도 고칩니다.
- 화면에서 단추를 숨겨도 서버의 검사는 그대로 둡니다.

참고: [OWASP: 기본은 거부, 모든 요청에서
확인](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html),
[OWASP API1:2023: 대상 수준의
권한](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/).

**Incorrect 1 (핸들러가 역할을 비교해서 빠뜨린 주소를 아무도 모릅니다):**

<<< ../examples/route-declare-access-on-every-operation/01-incorrect.ts

**Correct 1 (계약의 `access`가 필수이고 middleware가 핸들러 앞에서 막습니다):**

<<< ../examples/route-declare-access-on-every-operation/02-correct-1.ts

<<< ../examples/route-declare-access-on-every-operation/02-correct-2.ts

<<< ../examples/route-declare-access-on-every-operation/02-correct-3.ts

**Incorrect 2 (모두 읽은 뒤 볼 수 있는 주문만 남깁니다):**

<<< ../examples/route-declare-access-on-every-operation/03-incorrect.ts

**Correct 2 (볼 수 있는 범위를 query의 조건으로 넘깁니다):**

<<< ../examples/route-declare-access-on-every-operation/04-correct.ts
