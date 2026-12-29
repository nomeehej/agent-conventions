---
title: Keep One Language and Original Names
titleKo: 주석의 언어와 이름 표기
impact: MEDIUM
impactDescription: 한 저장소의 주석을 한 언어로 읽고 이름을 그대로 검색합니다
appliesWhen:
  - 주석의 언어를 정하거나 번역할 때
  - 주석에 화면, 버튼, 상태 문구, 코드의 이름을 적을 때
requiresSelected: sentence-describe-behavior-and-screen-state
tags: comments, sentences
---

## Keep One Language and Original Names

**Impact: MEDIUM (한 저장소의 주석을 한 언어로 읽고 이름을 그대로 검색합니다)**

주석의 언어는 프로젝트의 `AGENTS.md`가 정합니다.
정하지 않았으면 한국어로 씁니다.
한 저장소의 주석은 한 언어로 씁니다.

| 이름 | 표기 | 예 |
| --- | --- | --- |
| 화면과 기능의 이름 | 주석의 언어로 적습니다 | 라디오, 노드, 지식, 사용량, 마일스톤, 설정 |
| 버튼과 상태 문구 | 화면에 표시되는 글자 그대로 적습니다 | `Sync now`, `Needs you` |
| 코드의 이름 | 원문 그대로 적습니다 | `RadioTalk`, `radioTalk__lines` |
| 기술 용어 | 통용되는 우리말이나 한글 음차로 적습니다 | 캐시, 렌더, 트랜잭션 |

- 영어로 쓰는 프로젝트도 상자의 모양, 태그, 표기가 같습니다.
- 영어 문장은 현재형으로 쓰고 마침표를 찍습니다. 제목은 첫 글자만 대문자로 적습니다.

**Incorrect 1 (화면 이름은 영어로, 버튼의 글자는 번역해서 적습니다):**

<<< ../examples/sentence-keep-one-language-and-original-names/01-incorrect.ts

**Correct 1 (화면 이름은 한국어로, 버튼의 글자는 그대로 적습니다):**

<<< ../examples/sentence-keep-one-language-and-original-names/02-correct.ts

**Correct (영어로 쓰는 프로젝트도 같은 상자를 씁니다):**

<<< ../examples/sentence-keep-one-language-and-original-names/03-correct.ts
