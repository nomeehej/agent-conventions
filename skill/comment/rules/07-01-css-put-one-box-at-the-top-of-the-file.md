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

CSS 파일마다 최상단에 상자 하나를 두고 클래스마다 한 줄을 적습니다.
규칙 사이에는 주석을 두지 않습니다.

| 부분 | 기준 |
| --- | --- |
| 줄 | 줄마다 `/*`로 열고 `*/`로 닫습니다 |
| 오른쪽 끝 | 모든 줄의 `*/`가 140열에서 끝납니다. `check.mjs --fix`가 맞춥니다 |
| 제목 | 무엇의 스타일인지 적습니다. 예: 상품 페이지의 스타일 |
| 이름 줄 | 클래스를 앞의 점 없이 파일에 있는 차례로 적습니다. 표시되는 위치와 구성을 설명합니다 |
| 태그 줄 | `@desc`, `@constraint`, `@caution`, `@exception`, `@temporary`, `@ref`를 씁니다. `@desc`는 생략할 수 있습니다 |

- 크기와 간격은 구성을 설명하는 데 필요하면 적습니다. 예: 16px 아바타, 8px 간격.
- 함께 바꿔야 하는 다른 클래스와 파일은 `@caution`에 적습니다.
- 클래스의 이름을 옮긴 말밖에 적을 내용이 없으면 그 이름 줄은 적지 않습니다.
- 이름 줄이 하나도 없는 파일은 `@desc`에 쓰는 곳을 적습니다.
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
