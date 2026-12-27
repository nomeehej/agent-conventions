---
title: Connect Field Errors to Their Inputs
titleKo: 입력과 오류 문구의 연결
impact: HIGH
impactDescription: 스크린 리더 사용자가 입력에 들어섰을 때 무엇이 틀렸는지 듣습니다
appliesWhen:
  - 입력의 검증 오류나 도움말 문구를 추가, 변경할 때
  - 제출이 검증에 걸렸을 때의 처리를 추가, 변경할 때
  - 제외: 문구의 글자만 바꾸는 경우
reviewWith: a11y-announce-status-changes-in-a-live-region
tags: accessibility, form
---

## Connect Field Errors to Their Inputs

**Impact: HIGH (스크린 리더 사용자가 입력에 들어섰을 때 무엇이 틀렸는지 듣습니다)**

입력의 오류 문구는 `aria-describedby`로 그 입력에 연결하고 `aria-invalid`를 함께 지정합니다.
문구를 입력 옆에 그리기만 하면 화면을 보지 않는 사용자는 어느 입력의 오류인지 알 수 없기 때문입니다.

| 항목 | 지정하는 법 |
| --- | --- |
| `aria-invalid` | 검증에 걸린 동안 `true`입니다. 검증하기 전의 빈 필수 입력은 `true`가 아닙니다 |
| `aria-describedby` | 화면에 있는 문구의 `id`를 적습니다. 도움말과 오류가 함께 있으면 두 `id`를 공백으로 잇습니다 |
| 문구의 `id` | `useId`로 만듭니다. 한 컴포넌트에서 목록으로 그리는 입력은 뒤에 항목 `id`를 붙입니다 |
| 제출이 검증에 걸림 | 입력을 모두 검증해 문구를 채우고 오류가 있는 첫 입력으로 포커스를 옮깁니다. 알림 영역에는 오류 건수를 씁니다 |

- 테두리 색만 바꾸지 않고 문구를 함께 그립니다.
- 폼 라이브러리가 첫 오류 입력으로 포커스를 옮기면 같은 처리를 다시 쓰지 않습니다.
- 알림 영역에 건수를 함께 쓰는 이유는 입력에서 Enter로 제출하는 경우 때문입니다.
  포커스가 이미 그 입력에 있으면 `focus()`를 불러도 포커스가 움직이지 않아 연결된 문구를 다시 읽지 않습니다.
- 알림 영역을 두는 방법은 `a11y-announce-status-changes-in-a-live-region`을 따릅니다.

참고: [W3C WAI: 폼 알림](https://www.w3.org/WAI/tutorials/forms/notifications/),
[WCAG 기법 ARIA21: aria-invalid로 오류 입력 표시](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA21),
[React 문서: useId로 접근성 속성 연결](https://react.dev/reference/react/useId).

**Incorrect 1 (오류 문구를 그리지만 입력과 연결하지 않습니다):**

<<< ../examples/a11y-connect-field-errors-to-their-inputs/01-incorrect.tsx

**Correct 1 (입력에 오류 상태와 문구의 `id`를 지정합니다):**

<<< ../examples/a11y-connect-field-errors-to-their-inputs/02-correct.tsx

**Incorrect 2 (제출이 검증에 걸려도 포커스가 제출 버튼에 남습니다):**

<<< ../examples/a11y-connect-field-errors-to-their-inputs/03-incorrect.tsx

**Correct 2 (오류가 있는 입력으로 포커스를 옮깁니다):**

<<< ../examples/a11y-connect-field-errors-to-their-inputs/04-correct.tsx
