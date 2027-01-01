---
layer: full
readWhen: 카드를 만들거나 가리킬 때
---

# 질의 카드의 화면 설계서 배치와 프로젝트 단일 id

질의는 그 화면 설계서 `Questions`의 카드(`### usage-no-limit`)로,
화면 둘 이상에 걸치면 `project.md`에 두고 목록 파일은 만들지 않습니다.
id는 프로젝트에 하나뿐인 kebab-case 영어이며 `Q1` 같은 번호를 쓰지 않습니다.

질의는 그 화면 설계서의 `Questions`에 카드로 둡니다.
카드의 이름은 프로젝트 안에서 하나뿐인 kebab-case 영어 id입니다.
질의를 모은 목록 파일은 두지 않습니다. 카드가 원본이기 때문입니다.

## 배치

| 질의 | 위치 |
| --- | --- |
| 한 화면에 걸친 질의 | 그 화면 설계서의 `Questions` |
| 두 화면 이상이나 프로젝트 전체에 걸친 질의 | `project.md`의 `Questions` |
| 질의 없이 정한 결정 | 질의와 같은 위치. 닫힌 카드 |

- 카드 하나는 중분류 하나입니다. 제목은 `### usage-no-limit`처럼 id만 적습니다.
- 미결 카드를 앞에, 닫힌 카드를 뒤에 둡니다. 순서가 바뀌면 `목차`의 순서도 고칩니다.
- `목차`의 카드 줄은 기재 내용을 `미결 질의.`, `답변 완료 질의.`, `개발 결정.` 가운데 하나로 시작합니다.
- `개발 결정.`은 상태가 `Dev decision`인 카드에 씁니다.
- 미결 질의 수와 닫힌 질의 수는 적지 않습니다. 개수는 `check.ts`가 요약합니다.

## id

| 항목 | 쓰는 법 |
| --- | --- |
| 꼴 | 질의 대상을 가리키는 영어 낱말 두세 개. 예: `usage-no-limit`, `status-default` |
| 범위 | 프로젝트 안에서 하나. 화면 설계서마다 새로 매기지 않음 |
| 재사용 | 닫힌 카드의 id도 새 질의에 다시 쓰지 않음 |
| 금지 | `Q1`, `B4`, `D2`, `R6` 같은 옛 번호 |

## 가리키는 법

| 위치 | 쓰는 법 |
| --- | --- |
| 같은 파일의 카드 | `[usage-no-limit](#usage-no-limit)` |
| 다른 파일의 카드 | `[project.md list-state-in-url](project.md#list-state-in-url)` |
| 답을 기다리는 본문 값 | 값 뒤에 `Fallback [usage-no-limit](#usage-no-limit)` |

## 관련 규칙

- 2.2: 카드 안의 이름 줄과 표
- 2.5: 카드를 닫는 법

참고: [Michael Nygard: 아키텍처 결정 문서화](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).

**Incorrect 1 (화면 설계서마다 번호를 새로 매겨 같은 `Q1`이 두 파일에서 다른 질의가 됩니다):**

`coupon-list.md`

```markdown
### Q1

> 만료된 쿠폰을 기본 목록에 표시합니까?
```

`coupon-form.md`

```markdown
### Q1

> 정률 할인의 상한은 몇 퍼센트입니까?
```

**Correct 1 (카드는 프로젝트 단일 id로 이름 짓고 프로젝트 전체 결정은 `project.md`에 두어 다른 파일의 절을 가리킵니다):**

`coupon-list.md`

```markdown
**목차**

- [Questions](#questions): 답변이 필요한 질의와 답변 결과
  - [usage-no-limit](#usage-no-limit): 미결 질의. 총 발급 수량이 없는 쿠폰의 사용 현황
  - [status-default](#status-default): 미결 질의. 상태 선택의 기본값
  - [expired-in-list](#expired-in-list): 답변 완료 질의. 만료 쿠폰의 기본 목록 표시 여부
```

`project.md`

```markdown
**목차**

- [Questions](#questions): 프로젝트 전체에 걸친 질의와 결정
  - [list-state-in-url](#list-state-in-url): 개발 결정. 목록 조건의 보관 위치

## Questions

### list-state-in-url

> 목록 조건(상태, 검색어, 페이지)은 어디에 보관합니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 개발 |
| 상태 | Dev decision 2026-12-02 |
| 답변 | 주소에 보관. 화면 상태에는 미보관 |
|  | 주소 키 = `status`, `keyword`, `page` |
| 결정 사유 | 새로고침과 뒤로 가기에서 조건 복원. 화면 상태 보관 대안 기각 |
| 영향 범위 | [coupon-list.md State](coupon-list.md#state) |
|  | [Navigation](#navigation) `backToCouponList` |
```
