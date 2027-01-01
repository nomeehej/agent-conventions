---
layer: full
readWhen: `Shared`를 쓰거나 두 화면에 같은 행이 생길 때
---

# 여러 화면 공통 동작의 단일 기록

두 화면 이상이 쓰는 동작은 `project.md`의 `Shared`에 한 번 정하고,
화면 표는 그 화면의 규칙 문장 뒤에서 `[project.md Format](project.md#format)`처럼 가리킵니다.

두 화면 이상이 같은 동작을 쓰면 `project.md`의 `Shared`에 한 번만 정합니다.
한 화면만 쓰면 그 화면 설계서에 둡니다.
`Shared`는 구현 전에는 같은 동작을 한 번만 만든다는 약속이고, 구현 뒤에는 그 약속을 구현한 코드의 이름표입니다.

## 구성

| 항목 | 쓰는 법 |
| --- | --- |
| `Shared`의 중분류 | 동작 단위. `Navigation`, `Errors`, `Format`, 필요하면 `Copy`, `Reuse`. 코드 층(constant, widget)으로 묶지 않음 |
| `Shared`의 `공통 동작` 표 | 절, 사용 화면, 내용. 중분류마다 한 행 |
| `Navigation`의 표 | 동작, 규칙, 코드 |
| `Errors`의 표 | 오류, 반응, 화면 문구, 코드. 오류는 `로그인 만료`처럼 사람이 읽는 말이고 응답 코드 `401`이 아님 |
| `Format`의 표 | 항목, 규칙, 코드 |
| 중분류 표의 코드 칸 | 모든 표에 둠. 맨 뒤 칸 |
| 화면 설계서의 표 칸 | 이 화면의 사정과 규칙 문장 뒤에 `` [project.md Format](project.md#format) `formatDate` `` 꼴로 가리킴. 읽는 사람은 코드 이름으로 그 행을 찾음 |
| 화면 설계서의 `관련 정의` | 중분류 전체에 걸리는 정의. `` - 저장 후 이동: [project.md Navigation](project.md#navigation) `afterCouponSaved` `` 꼴 |
| 화면 설계서의 `Errors` | 공통 오류는 반응을 되풀이하지 않고 `공통 오류` 표에서 `` [project.md Errors](project.md#errors) `handleUnauthorized` `` 꼴로 가리킴 |
| 화면 설계서의 `Reuse` | 공용 부품의 `ui/` 경로는 그대로 적음 |

## 고쳐 쓰기

| 쓰지 않음 | 대신 |
| --- | --- |
| `- 공용 = 날짜, 숫자, 등록 이동` 나열 | 각 규칙을 `Rules` 표의 한 행으로 적고 칸 끝에서 가리킴 |
| `공용`, `공용 날짜 표기` 같은 꼬리표만 있는 칸 | 이 화면의 규칙 문장과 그 뒤의 가리킴 |
| 중분류마다 여러 화면이 쓰는 것은 `Shared`라는 문장 | 없음. 가리킴 자체가 공용 표시 |
| 코드 경로와 상수 이름만 늘어놓은 `Shared` | 사람이 읽는 항목과 규칙. 코드는 뒤 칸 |

## 유의 사항

- 화면 설계서는 공용 규칙도 그 화면의 쓰임과 함께 한 행으로 적습니다.
- 예를 들어 `7열 중 6열` 같은 이 화면의 사정 뒤에 공용 정의를 가리킵니다.
- 모달 입력란처럼 긴 명세는 그 부품을 처음 여는 화면 설계서 한 곳에 둡니다.
- `Shared`의 행은 그 명세가 있는 절을 `[coupon-form.md Coupon fields](coupon-form.md#coupon-fields)` 꼴로 가리킵니다.

## 관련 규칙

- 3.5: `Shared`가 들어가는 프로젝트 설계서
- 4.5: 다른 파일의 절을 가리키는 꼴

참고: [Write the Docs 원칙: 고유성](https://www.writethedocs.org/guide/writing/docs-principles/#unique),
[Google 문서 가이드: 중복은 악입니다](https://google.github.io/styleguide/docguide/best_practices.html).

**Incorrect 1 (공용 나열 줄과 꼬리표만 있어 화면 설계서에서 무슨 규칙인지 알 수 없습니다):**

`coupon-list.md`

```markdown
### Rules

여러 화면이 같이 쓰는 규칙은 코드 칸에 공용으로 표시합니다.

**표기 및 계산 규칙**

- 공용 = `formatDate`, `formatNumber`, `goToCouponForm`

| 규칙 | 내용 | 코드 |
| --- | --- | --- |
| 사용 기간 | 공용 날짜 표기 | 공용 |
| 사용 현황 | 공용 숫자 표기 | `formatUsage` |
```

**Correct 1 (프로젝트 설계서는 사람이 읽는 항목과 코드 이름으로 정하고 화면 설계서는 규칙 문장 뒤에서 가리킵니다):**

`project.md`

```markdown
### Format

**공통 표기**

| 항목 | 규칙 | 코드 |
| --- | --- | --- |
| 날짜 | `YYYY-MM-DD`. 시각 없음 | `formatDate` |
| 숫자 | 천 단위 쉼표. 소수 없음 | `formatNumber` |
| 빈 값 | 값이 없는 칸 = `-` | `copy_empty_value_text` |
```

`coupon-list.md`

```markdown
### Rules

**표기 및 계산 규칙**

| 규칙 | 내용 | 코드 |
| --- | --- | --- |
| 사용 기간 | `YYYY-MM-DD ~ YYYY-MM-DD`. [project.md Format](project.md#format) `formatDate` | `formatDate` |
| 사용 현황 | `사용 수 / 총 발급 수량` | `formatUsage` |
|  | 숫자는 천 단위 쉼표. [project.md Format](project.md#format) `formatNumber` |  |
|  | 총 발급 수량이 없으면 `제한 없음`. Fallback [usage-no-limit](#usage-no-limit) |  |
```
