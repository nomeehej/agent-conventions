---
title: Announce Status Changes in a Live Region
titleKo: 포커스 없이 바뀌는 상태 글의 알림 영역 배치
impact: HIGH
impactDescription: 화면을 보지 않는 사용자도 조작 결과를 듣습니다
appliesWhen:
  - 저장 결과, 검색 건수, 진행 상태처럼 포커스를 옮기지 않고 바뀌는 글을 추가, 변경할 때
  - 제외: 포커스가 새 화면이나 모달로 옮겨 가는 경우
  - 제외: 문구의 글자만 바꾸는 경우
reviewWith: a11y-connect-field-errors-to-their-inputs
tags: accessibility, status
---

## Announce Status Changes in a Live Region

**Impact: HIGH (화면을 보지 않는 사용자도 조작 결과를 듣습니다)**

포커스를 옮기지 않고 바뀌는 상태 글은 `role="status"`를 지정한 알림 영역 안에 씁니다.
알림 영역은 글이 생기기 전부터 비운 채로 렌더합니다.
보조 기술은 이미 있던 영역 안의 변화를 알리기 때문입니다.

| 바뀌는 글 | 처리 |
| --- | --- |
| 저장 완료, 검색 결과 건수, 진행 상태 | `role="status"`. 읽던 말이 끝난 뒤에 알립니다 |
| 세션 만료처럼 바로 조치해야 하는 경고 | `role="alert"`. 읽던 말을 끊고 알립니다 |
| 숫자처럼 영역의 일부만 바뀌는 글 | `aria-atomic="true"`를 더해 문장 전체를 읽게 합니다 |
| 제출이 검증에 걸린 폼의 오류 건수 | `role="status"`. 입력마다의 오류 문구는 `a11y-connect-field-errors-to-their-inputs`를 따릅니다 |

- 조건에 따라 바꾸는 대상은 알림 영역이 아니라 그 안의 글입니다.
- 앱에 토스트 영역이 있으면 화면마다 알림 영역을 새로 만들지 않습니다.
- `showModal()`로 연 모달 안의 상태 글은 그 모달 안의 알림 영역에 씁니다.
  모달이 열린 동안에는 보조 기술이 모달 밖의 토스트 영역을 읽지 않기 때문입니다.
- 알림을 읽게 하려고 포커스를 옮기지 않습니다. 사용자가 하던 조작이 끊기기 때문입니다.

참고: [WCAG 2.2 이해 문서: 4.1.3 상태 메시지](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html),
[WCAG 기법 ARIA22: role=status로 상태 메시지 표시](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22),
[MDN: ARIA 라이브 영역](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions).

**Incorrect 1 (검색 건수가 바뀌어도 보조 기술에 알리지 않습니다):**

<<< ../examples/a11y-announce-status-changes-in-a-live-region/01-incorrect.tsx

**Correct 1 (건수를 알림 영역에 씁니다):**

<<< ../examples/a11y-announce-status-changes-in-a-live-region/02-correct.tsx

**Incorrect 2 (알림 영역을 글과 함께 새로 렌더합니다):**

<<< ../examples/a11y-announce-status-changes-in-a-live-region/03-incorrect.tsx

**Correct 2 (알림 영역은 늘 두고 안의 글만 바꿉니다):**

<<< ../examples/a11y-announce-status-changes-in-a-live-region/04-correct.tsx
