---
title: Ask Before Building When UX Notes and GUI Disagree
titleKo: UX 메모와 GUI 화면 불일치의 구현 전 질문
impact: HIGH
impactDescription: 어긋난 두 디자인 중 하나를 말없이 선택해 구현했다가 되돌리는 비용을 막습니다
appliesWhen:
  - Figma 메모, 변경 이력, 와이어프레임에 GUI 화면과 다른 조건, 순서, 문구가 있을 때
  - 같은 화면이 UX 파일과 GUI 파일에 다르게 그려져 있을 때
tags: intent, ux, questions
---

## Ask Before Building When UX Notes and GUI Disagree

**Impact: HIGH (어긋난 두 디자인 중 하나를 말없이 선택해 구현했다가 되돌리는 비용을 막습니다)**

UX 메모와 GUI 화면은 따로 고쳐져 한쪽만 최신인 일이 흔합니다.
메타데이터 한 번에 메모와 화면이 함께 오므로 어긋난 지점을 찾아 구현 전에 묻습니다.

```mermaid
flowchart LR
	q1{"문구만<br>다른가?"} -- 아니요 --> q2{"질문할 수 있는<br>실행인가?"} -- 아니요 --> q3{"날짜가 적힌<br>이력이 있는가?"} -- 아니요 --> r4("GUI 화면을 따름")
	q1 -- 예 --> r1("GUI 화면을 따르고<br>출처에 적음")
	q2 -- 예 --> r2("구현 전에 질문")
	q3 -- 예 --> r3("가장 최근<br>이력을 따름")
```

| 어긋남 | 처리 |
| --- | --- |
| 메모의 조건과 화면이 다름. 정렬 기준, 노출 개수, 노출 기간 | 두 노드 id와 내용을 나란히 적어 질문합니다 |
| 이력 표의 최근 요청이 화면에 반영되지 않음 | 두 노드 id와 요청 날짜를 적어 질문합니다. 답을 기다릴 수 없으면 이력을 따릅니다 |
| 위계나 순서가 다름. 구역 순서, 필드 순서, 필수 표시 | 질문합니다 |
| 문구만 다름 | GUI 화면을 따르고 보고의 출처 항목에 적습니다 |

- 질문은 한 번에 모아 구현 전에 합니다.
- 사용자가 질문하지 말고 진행하라고 했거나 답을 받을 수 없는 실행일 때만 답을 기다릴 수 없는 경우로 봅니다.
  그때는 날짜가 적힌 가장 최근 이력 항목을, 이력이 없으면 GUI 화면을 따릅니다.
  선택한 쪽과 근거는 보고의 질문 목록에 남깁니다.
- 설계 문서의 근거 자료로 읽을 때는 질문을 보고에 모으지 않고 설계 문서의 질의 목록으로 넘깁니다.
- 두 파일을 합친 새 디자인을 만들지 않습니다.

**Incorrect 1 (메모와 다른 화면을 말없이 따라 구현합니다):**

<<< ../examples/intent-ask-when-ux-notes-and-gui-disagree/01-incorrect.txt

**Correct 1 (두 출처를 나란히 적어 구현 전에 묻습니다):**

<<< ../examples/intent-ask-when-ux-notes-and-gui-disagree/02-correct.txt
