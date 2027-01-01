---
layer: brief
---

# 코드 정본 값의 문서 복제 금지

구현 전에 정할 내용만 적고 CSS 실측 값, mock 값, 테스트 코드, 작업 경위처럼 코드나 git이 정본인 것은 베끼지 않습니다.
구현이 끝나면 남은 그런 값만 지우고 응답 필드, 주소 키, mock 사례, 시나리오 문장, `Tree`는 둡니다.

설계서에는 구현 전에 정해야 하는 내용만 둡니다.
코드가 생긴 뒤 정본이 코드인 값은 설계서에 베끼지 않습니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"구현 전에<br>정해야 하는가?"} -- 아니요 --> r1("설계서에 두지 않고<br>정본을 가리킴")
	q1 -- 예 --> q2{"코드와 함께<br>바뀌는 목록인가?"} -- 예 --> r2("설계서에 두고<br>테스트 제목과 맞춤")
	q2 -- 아니요 --> r3("본문 표에 한 행")
```

## 설계서와 정본

| 두는 내용 | 두지 않는 내용 | 그 정보의 정본 |
| --- | --- | --- |
| 폭 급, 정렬, 위치 | CSS 실측 값 | 스타일시트 |
| 응답 필드, 주소 키, 값 규칙 | 더미 데이터와 mock 값 | mock 폴더 |
| mock의 출처와 덮는 사례 | mock 파일의 줄 | mock 폴더 |
| 시나리오 ID와 문장 | 테스트 코드 | 테스트 폴더. 테스트 제목이 `[ID] 문장`을 그대로 씀 |
| `Tree`의 파일 구성과 한 줄 설명 | 파일 내용 | 소스 |
| `Revisions`의 개정 이력 | 작업 경위, 커밋 목록 | 코드 저장소의 git 기록 |
| 구성 요소 표의 `Figma` 칸 노드 id | 읽은 노드 전체 표 | Figma 파일 |

## 구현 뒤 정리

- 구현이 끝나면 설계서는 화면 동작을 찾아보는 자료가 됩니다.
- 그때 위 표의 두지 않는 내용이 남아 있으면 지웁니다.
- 두는 내용은 지우지 않습니다.

참고: [Design Docs at Google: API와 스키마](https://www.industrialempathy.com/posts/design-docs-at-google/#apis),
[Write the Docs 원칙: 고유성](https://www.writethedocs.org/guide/writing/docs-principles/#unique).

**Incorrect 1 (CSS 실측 값과 mock 값을 적어 두어 코드와 설계서를 둘 다 고쳐야 합니다):**

`coupon-list.md`

```markdown
### Filter bar

**조건 줄 CSS**

| 선택자 | 값 |
| --- | --- |
| `.filter-bar` | `gap: 12px; padding: 16px 20px` |
| `.filter-bar__keyword` | `width: 240px; height: 36px; line-height: 20px` |

**mock 데이터**

- 진행 중 7건, 초안 4건, 일시 중지 6건, 만료 3건
- 첫 행 `WELCOME10`, 신규 가입 10% 할인, `128 / 1,000`
```

**Correct 1 (위치와 규칙, mock의 출처와 사례만 적고 값은 정본을 가리킵니다):**

`coupon-list.md`

```markdown
### Filter bar

**조건 줄 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 2 | 검색어 | 쿠폰 코드나 이름의 일부 | 20:114 |
|  |  | 폭 240 급. 안쪽 치수 = `ui/text-field` 기본값 |  |
```

`coupon-list.md`

```markdown
### Data and API

**mock 응답**

| API | 응답 | 파일 |
| --- | --- | --- |
| `/api/coupons` | BE 전 = Kubb 생성기 기반, 여러 상태를 포함한 20건 | `make-coupons.ts` |

**mock 사례**

| 사례 | API | 변경 값 | 검사 |
| --- | --- | --- | --- |
| 쿠폰 없음 | `/api/coupons` | `items` = `[]` | CPL-012 |
| 총 발급 수량 없음 | `/api/coupons` | `items[0].quantity` = `null` | CPL-016 |
```
