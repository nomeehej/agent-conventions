---
title: Keep Code-Owned Values Out of the Doc
titleKo: 코드 정본 값의 문서 복제 금지
impact: HIGH
impactDescription: 코드와 문서를 둘 다 고쳐야 하는 일과 접힌 절 속에서 길어지는 문서를 막습니다
appliesWhen:
  - 화면 설계서에 구현용 정보를 넣을 때
  - 화면 설계서에 `<details>` 접기를 더하려 할 때
  - 구현이 끝난 화면 설계서를 정리할 때
tags: structure, details, fold, source-of-truth
---

## Keep Code-Owned Values Out of the Doc

**Impact: HIGH (코드와 문서를 둘 다 고쳐야 하는 일과 접힌 절 속에서 길어지는 문서를 막습니다)**

문서에는 구현 전에 정해야 하는 내용만 펼쳐 둡니다.
코드가 생긴 뒤 정본이 코드인 값은 문서에 베끼지 않습니다.

### 판단 기준

```mermaid
flowchart LR
	q1{"구현 전에<br>정해야 하는가?"} -- 아니요 --> r1("문서에 두지 않고<br>정본을 가리킴")
	q1 -- 예 --> q2{"코드와 함께<br>바뀌는 목록인가?"} -- 예 --> r2("문서에 두고<br>대조 스크립트로 맞춤")
	q2 -- 아니요 --> r3("본문 표에 한 줄")
```

### 문서와 정본

| 두는 내용 | 두지 않는 내용 | 그 정보의 정본 |
| --- | --- | --- |
| 폭 급, 정렬, 위치 | CSS 실측 값 | 스타일시트 |
| 응답 필드, 주소 key, 값 규칙 | 더미 데이터와 mock 값 | mock 폴더 |
| mock의 출처와 덮는 경우 | mock 파일의 줄 | mock 폴더 |
| 시나리오 ID와 문장 | 테스트 코드 | 테스트 폴더. 대조 스크립트가 문서와 맞춤 |
| 코드 트리와 한 줄 주석 | 파일 내용 | 소스 |
| — | 개정 이력, 작업 경위 | git과 변경 요청서 |
| — | 읽은 노드 전체 표 | `Sources` 절의 몇 줄 |

### 접기

- 구현 상세를 `<details>`로 접지 않습니다.
- 한두 줄을 접으면 뜻이 안 보입니다.
- 긴 내용을 접으면 줄여야 할 내용이 그대로 남습니다.
- 접는 것은 질의 하나하나와 `Sources` 절뿐입니다.
- `Sources`는 `<details open>`으로 펼쳐 둡니다.

### 구현 뒤 정리

- 구현이 끝나면 문서는 화면 동작을 찾아보는 자료가 됩니다.
- 그때 표의 두지 않는 내용이 남아 있으면 지웁니다.
- 두는 내용은 지우지 않습니다.

참고: [Design Docs at Google: API와 스키마](https://www.industrialempathy.com/posts/design-docs-at-google/#apis),
[Write the Docs 원칙: 고유성](https://www.writethedocs.org/guide/writing/docs-principles/#unique).

**Incorrect 1 (CSS 실측 값과 mock 값을 접어 두어 코드와 문서를 둘 다 고쳐야 합니다):**

<<< ../examples/structure-keep-code-owned-values-out/01-incorrect.markdown

**Correct 1 (위치와 규칙, mock의 출처와 경우만 펼쳐 두고 값은 정본을 가리킵니다):**

<<< ../examples/structure-keep-code-owned-values-out/02-correct.markdown
