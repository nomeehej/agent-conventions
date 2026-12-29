---
title: Close Comments on Each Line
titleKo: 줄마다 닫는 CSS 이유 주석
impact: MEDIUM
impactDescription: 스타일시트에 선언만 남고 잘못 고치기 쉬운 곳의 이유가 바로 보입니다
appliesWhen:
  - CSS 파일에 주석을 추가하거나 기존 주석을 바꿀 때
  - 스타일시트를 구역으로 나누는 주석을 쓰려 할 때
  - 제외: `stylelint-disable` 같은 도구 지시 주석만 쓰는 경우
tags: docs, comments
---

## Close Comments on Each Line

**Impact: MEDIUM (스타일시트에 선언만 남고 잘못 고치기 쉬운 곳의 이유가 바로 보입니다)**

CSS 주석에는 지우면 스타일을 잘못 고치게 될 이유만 그 블록이나 선언 바로 위에 두 줄까지 적습니다.
구역은 BEM 요소 이름이 드러내므로 주석으로 나누지 않습니다.

| 주석 | 쓰는 법 |
| --- | --- |
| 이유 | `/* 이유 */` 한 줄이나 두 줄. 줄마다 `/* … */`로 닫습니다 |
| 구역 이름, 상자 | 쓰지 않습니다 |
| 여러 줄에 걸친 `/* … */`, 빈 `/* */` | 쓰지 않습니다. 빈 주석은 `comment-no-empty`에 걸립니다 |
| `stylelint-disable` 같은 도구 지시 | 그 도구의 꼴을 따릅니다 |

줄마다 닫은 둘째 줄은 앞 주석 바로 뒤에 붙습니다.
stylelint `comment-empty-line-before`의 `ignore`에 `"after-comment"`를 더해야 통과합니다.
설정은 `tooling-configure-stylelint-to-enforce-these-rules`가 정합니다.
문장과 낱말은 `typescript/docs-write-comments-about-purpose-and-constraints`를 따릅니다.

참고: [stylelint comment-empty-line-before](https://stylelint.io/user-guide/rules/comment-empty-line-before/),
[stylelint comment-no-empty](https://stylelint.io/user-guide/rules/comment-no-empty/).

**Incorrect 1 (구역마다 상자를 두고 선언으로 보이는 내용을 적습니다):**

<<< ../examples/docs-close-comments-on-each-line/01-incorrect.css

**Correct 1 (상자를 지우고 선언만 봐서는 모르는 이유를 그 선언 위에 적습니다):**

<<< ../examples/docs-close-comments-on-each-line/02-correct.css

**Incorrect 2 (여러 줄에 걸친 블록 주석 하나로 적습니다):**

<<< ../examples/docs-close-comments-on-each-line/03-incorrect.css

**Correct 2 (줄마다 `/* */`로 닫습니다):**

<<< ../examples/docs-close-comments-on-each-line/04-correct.css
