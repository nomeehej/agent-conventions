---
title: Put One Box at the Top of a CSS File
titleKo: CSS 파일 최상단의 상자
impact: HIGH
impactDescription: 스타일 규칙이 끊기지 않고 클래스의 설명이 한곳에 모입니다
appliesWhen:
  - CSS 파일에 주석을 추가하거나 바꿀 때
  - CSS 파일의 클래스를 추가, 삭제하거나 이름을 바꿀 때
requiresSelected: shape-lay-out-a-box-as-title-rows-and-tags, shape-write-one-name-on-one-row
tags: comments, css
---

## Put One Box at the Top of a CSS File

**Impact: HIGH (스타일 규칙이 끊기지 않고 클래스의 설명이 한곳에 모입니다)**

CSS 파일의 주석은 최상단의 상자 하나에 모으고 클래스마다 한 줄을 적습니다.
규칙 사이에는 주석을 두지 않습니다.

| 부분 | 기준 |
| --- | --- |
| 줄 | 줄마다 `/*`로 열고 `*/`로 닫습니다 |
| 오른쪽 끝 | 모든 줄의 `*/`가 140열에서 끝납니다. `check.mjs --fix`가 맞춥니다 |
| 제목 | 무엇의 스타일인지 적습니다. 예: 상품 페이지의 스타일 |
| 이름 줄 | 클래스를 앞의 점 없이 파일에 있는 차례로 적습니다 |
| 태그 줄 | `@constraint`, `@caution`, `@exception`, `@temporary`, `@ref`를 씁니다 |

- 클래스의 이름과 선언으로 알 수 있는 내용은 적지 않습니다. 수치를 정한 이유와 다른 파일과의 관계를 적습니다.
- 적을 내용이 없는 파일에는 상자를 두지 않습니다.
- `stylelint-disable` 같은 도구의 지시는 그 도구가 정한 위치에 둡니다.
- stylelint의 `comment-no-empty`는 끕니다. 상자의 빈 줄이 걸리기 때문입니다.
- `comment-empty-line-before`의 `ignore`에는 `"after-comment"`를 넣습니다.

참고: [stylelint comment-no-empty](https://stylelint.io/user-guide/rules/comment-no-empty/),
[stylelint comment-empty-line-before](https://stylelint.io/user-guide/rules/comment-empty-line-before/).

**Incorrect 1 (규칙마다 바로 위에 주석을 둡니다):**

<<< ../examples/css-put-one-box-at-the-top-of-the-file/01-incorrect.css

**Correct 1 (최상단의 상자에 클래스마다 한 줄을 적습니다):**

<<< ../examples/css-put-one-box-at-the-top-of-the-file/02-correct.css

**Incorrect 2 (여러 줄을 주석 하나로 묶습니다):**

<<< ../examples/css-put-one-box-at-the-top-of-the-file/03-incorrect.css

**Correct 2 (줄마다 닫고 오른쪽 끝을 맞춥니다):**

<<< ../examples/css-put-one-box-at-the-top-of-the-file/04-correct.css
