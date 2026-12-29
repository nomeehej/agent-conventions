---
title: Keep Code-Owned Values Out of the Doc
titleKo: 코드 정본 값의 문서 복제 금지
impact: HIGH
impactDescription: 코드와 문서를 둘 다 고쳐야 하는 일과 구현 값이 쌓여 문서가 길어지는 일을 막습니다
appliesWhen:
  - 화면 설계서에 구현용 정보를 넣을 때
  - 구현이 끝난 화면 설계서를 정리할 때
tags: structure, source-of-truth
---

## Keep Code-Owned Values Out of the Doc

**Impact: HIGH (코드와 문서를 둘 다 고쳐야 하는 일과 구현 값이 쌓여 문서가 길어지는 일을 막습니다)**

설계서에는 구현 전에 정해야 하는 내용만 둡니다.
코드가 생긴 뒤 정본이 코드인 값은 설계서에 베끼지 않습니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"구현 전에<br>정해야 하는가?"} -- 아니요 --> r1("설계서에 두지 않고<br>정본을 가리킴")
	q1 -- 예 --> q2{"코드와 함께<br>바뀌는 목록인가?"} -- 예 --> r2("설계서에 두고<br>테스트 제목과 맞춤")
	q2 -- 아니요 --> r3("본문 표에 한 행")
```

### 설계서와 정본

| 두는 내용 | 두지 않는 내용 | 그 정보의 정본 |
| --- | --- | --- |
| 폭 급, 정렬, 위치 | CSS 실측 값 | 스타일시트 |
| 응답 필드, 주소 키, 값 규칙 | 더미 데이터와 mock 값 | mock 폴더 |
| mock의 출처와 덮는 사례 | mock 파일의 줄 | mock 폴더 |
| 시나리오 ID와 문장 | 테스트 코드 | 테스트 폴더. 테스트 제목이 `[ID] 문장`을 그대로 씀 |
| `Tree`의 파일 구성과 한 줄 설명 | 파일 내용 | 소스 |
| `Revisions`의 개정 이력 | 작업 경위, 커밋 목록 | 코드 저장소의 git 기록 |
| 구성 요소 표의 `Figma` 칸 노드 id | 읽은 노드 전체 표 | Figma 파일 |

### 구현 뒤 정리

- 구현이 끝나면 설계서는 화면 동작을 찾아보는 자료가 됩니다.
- 그때 위 표의 두지 않는 내용이 남아 있으면 지웁니다.
- 두는 내용은 지우지 않습니다.

참고: [Design Docs at Google: API와 스키마](https://www.industrialempathy.com/posts/design-docs-at-google/#apis),
[Write the Docs 원칙: 고유성](https://www.writethedocs.org/guide/writing/docs-principles/#unique).

**Incorrect 1 (CSS 실측 값과 mock 값을 적어 두어 코드와 설계서를 둘 다 고쳐야 합니다):**

<<< ../examples/structure-keep-code-owned-values-out/01-incorrect.markdown [coupon-list.md]

**Correct 1 (위치와 규칙, mock의 출처와 사례만 적고 값은 정본을 가리킵니다):**

<<< ../examples/structure-keep-code-owned-values-out/02-correct-1.markdown [coupon-list.md]

<<< ../examples/structure-keep-code-owned-values-out/02-correct-2.markdown [coupon-list.md]
