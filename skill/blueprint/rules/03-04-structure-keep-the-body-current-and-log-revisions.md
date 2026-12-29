---
title: Keep the Body Current and Log Revisions
titleKo: 현행 본문과 개정 이력 분리
impact: HIGH
impactDescription: 변경을 본문에 날짜가 붙은 절로 쌓아 설계서가 현행 내용이 아니라 이력이 되는 일을 막습니다
appliesWhen:
  - 전달문, Figma 새 판, spec 새 커밋, 질의 답변을 받아 설계서를 고칠 때
  - 설계서 본문에 날짜가 붙은 절이나 이름 줄을 더하려 할 때
tags: structure, revisions, current
---

## Keep the Body Current and Log Revisions

**Impact: HIGH (변경을 본문에 날짜가 붙은 절로 쌓아 설계서가 현행 내용이 아니라 이력이 되는 일을 막습니다)**

본문에는 현행 값만 둡니다.
밖에서 받은 변경과 받은 답변은 파일 끝 `Reference`의 `Revisions` 표에 적고 본문은 현행 값으로 고쳐 씁니다.
설계서는 공유 저장소에 커밋하지 않는 비공개 파일이라 git 기록에서 옛 값을 찾을 수 없기 때문입니다.
변경 전의 값은 `Revisions` 표에만 남깁니다.

### 구성

`개정 이력` 표는 최근 일자부터 적습니다.

| 칸 | 쓰는 법 |
| --- | --- |
| 일자 | 받은 날. 같은 날 받은 항목은 첫 칸을 비운 이어지는 행 |
| 근거 | 받은 자료. `Figma 12-08`, `전달문 12-08`, `spec 12-01`, `응답 캡처 12-03`, `기획 답변` |
| 항목 | 바뀐 항목의 이름 |
| 변경 내용 | `이전 값 → 현행 값` |
| 처리 | `반영`, `제외`, `질의 등록` 가운데 하나와 본문 위치나 까닭. 예: `반영. [Coupons table](#coupons-table) 상태 칩` |

첫 행은 문서를 처음 쓴 날의 `최초 작성`입니다.

### 판단 기준

| 들어온 변경 | 처리 |
| --- | --- |
| 전달문, Figma 새 판, spec 새 커밋, 응답 캡처 | 항목마다 `Revisions` 한 행. 반영하는 항목은 본문을 현행 값으로 고쳐 씀 |
| 받지 않기로 한 항목 | 본문은 그대로 둠. 처리 칸에 `제외`와 까닭 |
| 남의 답이 있어야 정할 수 있는 항목 | 질의 카드를 쓰고 처리 칸에 `질의 등록`과 질의 id |
| 질의 답변 | 카드를 제자리에서 닫고 `Revisions` 한 행. `question-close-cards-in-place-with-the-result` |
| 대화에서 들어온 사용자의 수정 요청 | 본문을 고치고 `문서 정보`의 개정일을 올림 |

### 유의 사항

- `Revisions`에 행을 더하면 `문서 정보`의 개정일도 그 일자로 고칩니다.
- 본문에는 날짜가 붙은 중분류나 이름 줄을 만들지 않습니다.
- 본문에 `12-08부터`, `변경 전` 같은 경위를 적지 않습니다.
- 여러 파일에 걸친 변경은 고친 파일마다 그 파일의 `Revisions`에 행을 더합니다.
- `Revisions`의 행은 지우지 않습니다.

참고: [Design Docs at Google: 구현 중 갱신](https://www.industrialempathy.com/posts/design-docs-at-google/),
[Write the Docs 원칙: 최신성](https://www.writethedocs.org/guide/writing/docs-principles/#current).

**Incorrect 1 (변경을 날짜가 붙은 중분류로 본문에 쌓으면 옛 값과 새 값이 함께 남습니다):**

<<< ../examples/structure-keep-the-body-current-and-log-revisions/01-incorrect.markdown [coupon-list.md]

**Correct 1 (받은 변경은 `Revisions`에 항목마다 적고 본문은 현행 값으로 고쳐 씁니다):**

<<< ../examples/structure-keep-the-body-current-and-log-revisions/02-correct-1.markdown [coupon-list.md]

<<< ../examples/structure-keep-the-body-current-and-log-revisions/02-correct-2.markdown [coupon-list.md]
