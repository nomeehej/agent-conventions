---
title: Keep the Body Current and Log Changes Apart
titleKo: 현행 본문과 변경 요청서 분리
impact: HIGH
impactDescription: 변경을 본문에 날짜 꼬리표 절로 흡수해 문서가 현행 내용이 아니라 이력이 되는 일을 막습니다
appliesWhen:
  - 전달문, Figma 수정, spec 갱신을 받아 설계 문서를 고칠 때
  - 화면 설계서에 날짜가 붙은 절이나 소제목을 더하려 할 때
tags: structure, change, revised
---

## Keep the Body Current and Log Changes Apart

**Impact: HIGH (변경을 본문에 날짜 꼬리표 절로 흡수해 문서가 현행 내용이 아니라 이력이 되는 일을 막습니다)**

밖에서 한 건으로 들어온 변경은 변경 요청서로 받고 본문은 현행 내용으로 고쳐 씁니다.
대화에서 들어온 수정 요청은 본문을 고치고 `revised`를 올립니다.

### 구성

| 변경 요청서 절 | 내용 |
| --- | --- |
| `Overview` | 무엇이 왔나. 전달문, Figma 판, spec 커밋. 반영, 제외, 질의의 수. 상태 |
| `Items` | 표. 화면, 항목, 지금 → 바뀜, 처리 |
| `Figures` | 캡처와 번호 |
| `Done` | 반영 커밋과 화면 설계서 갱신 확인 목록 |

### 판단 기준

| 변경이 들어온 경로 | 처리 |
| --- | --- |
| 전달문, 새 Figma 판, spec 새 커밋처럼 밖에서 한 건으로 들어옴 | `change/<YYMMDD>-<주제>.md` 한 장으로 받음 |
| 대화에서 들어온 수정 요청 | 본문을 고치고 `revised`를 올림 |

### 변경의 수명

변경의 수명은 받음, 반영, 본문 고쳐 쓰기, `Done`입니다.

- 반영이 끝나면 화면 설계서의 그 절을 현행 내용으로 고쳐 쓰고 `revised`를 올립니다. 옛 값은 지웁니다.
- 새 질의는 그 화면 설계서의 `Questions` 절에 쓰고 변경 요청서는 링크만 둡니다.
- 변경 요청서는 `Done` 뒤에도 기록으로 남깁니다.
- 화면 설계서 본문에는 날짜가 붙은 절을 만들지 않습니다.
- 어느 변경이 어느 줄을 바꿨는지는 git과 변경 요청서에서 알 수 있습니다. 본문에 "10-01부터"를 적지 않습니다.

참고: [Design Docs at Google: 구현 중 갱신](https://www.industrialempathy.com/posts/design-docs-at-google/),
[Write the Docs 원칙: 최신성](https://www.writethedocs.org/guide/writing/docs-principles/#current).

**Incorrect 1 (변경을 날짜 꼬리표 소제목으로 본문에 쌓으면 옛 값과 새 값이 함께 남습니다):**

<<< ../examples/structure-keep-the-body-current-and-log-changes-apart/01-incorrect.markdown

**Correct 1 (변경 요청서로 받고 본문은 현행 내용으로 고쳐 씁니다):**

<<< ../examples/structure-keep-the-body-current-and-log-changes-apart/02-correct-1.markdown [change/261015-figma.md]

<<< ../examples/structure-keep-the-body-current-and-log-changes-apart/02-correct-2.markdown [screen/orders.md]
