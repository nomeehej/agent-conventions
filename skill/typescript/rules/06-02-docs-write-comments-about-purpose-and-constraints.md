---
title: Write Comments About Purpose and Constraints
titleKo: 이름에 없는 이유와 제약을 적는 주석 문장
impact: HIGH
impactDescription: 몇 해 뒤에 코드를 여는 사람도 주석을 한눈에 읽고 고칠 수 있습니다
appliesWhen:
  - TypeScript, TSX의 주석 문구를 추가, 수정, 번역하거나 검토할 때
  - 주석 바로 아래 코드를 바꿀 때
  - 블록 주석이나 TSDoc 태그를 쓰려 할 때
tags: docs, comments
---

## Write Comments About Purpose and Constraints

**Impact: HIGH (몇 해 뒤에 코드를 여는 사람도 주석을 한눈에 읽고 고칠 수 있습니다)**

주석에는 이름과 시그니처에 없는 이유와 제약만 적습니다.
`//` 줄 주석만 쓰고 `/** */`, `/* */`, JSX `{/* */}` 블록 주석은 쓰지 않습니다.
위치와 상자 모양은 `docs-put-boxes-on-types-and-constants`가 정합니다.

### 언어

주석 언어는 프로젝트의 AGENTS.md가 정하고, 정하지 않았으면 한국어입니다.
한 저장소의 주석은 한 언어로 씁니다.
코드 이름, 제품 이름, 약어는 원문 그대로 씁니다.

| 언어 | 문장 |
| --- | --- |
| 한국어 | 합쇼체(`~합니다`, `~입니다`)로 쓰고 마침표를 찍습니다. 상자 제목은 명사구입니다 |
| 영어 | 현재형 평서문으로 쓰고 마침표를 찍습니다. 상자 제목은 대문자입니다 |

우리말로 통하는 낱말은 우리말이나 흔한 음차로 씁니다(요청, 상품, 리셋).
우리말이 없는 기술 용어는 한글 음차로 씁니다(프로바이더, 래퍼, 렌더).
조사는 영어 낱말 뒤에도 붙여 씁니다(`MUI가`).

### 고정 이름

아래 사실은 `// 예외: 문장`처럼 이름과 쌍점을 앞에 붙입니다.
상자 안에서는 쌍점 없이 이름 줄로 적습니다.

| 한국어 | 영어 | 뜻 |
| --- | --- | --- |
| `제약` | `Constraint` | 바깥(API, 라이브러리, 명세, 기획)이 정해 코드가 따르는 조건 |
| `예외` | `Exception` | 규칙을 비껴간 자리와 근거. `docs-justify-convention-exceptions-with-a-reason-comment`가 정합니다 |
| `임시` | `Temporary` | 없어질 사실과 지울 조건 |

출처는 문장 끝 마침표 앞 괄호에 적습니다.
누가 정했는지와 연도를 포함한 날짜, 또는 티켓 ID입니다.
`(백엔드 답변 2026-10-14)`, `(기획 PLAN-123)`가 그 예이고 날짜만 있는 `(2026-10-14)`는 출처가 아닙니다.

### 내용

| 내용 | 판정 |
| --- | --- |
| 이유, 제약, 단위, 경계값 | 적습니다. 원인과 결과는 `그래서`, `because`처럼 문장으로 잇습니다 |
| 모르고 고치면 다른 파일이 깨지는 관계(같은 쿼리 키를 쓰는 곳, 무효화하는 곳) | 적습니다 |
| 이름과 코드로 드러나는 것, 부르는 API 경로 | 쓰지 않습니다 |
| 예전 동작, 바뀐 경위, AI 도움 표시 | 쓰지 않습니다. 커밋 메시지에 둡니다 |
| `@param`, `@deprecated`, `@api` 같은 태그 | 쓰지 않습니다. 폐기 예정은 `임시`로 대체 이름과 함께 적습니다 |
| 비유와 의인화(`몫`, `껍데기`, `babysit`) | 쓰지 않습니다. `담당`, `래퍼`, `실패`처럼 그대로 적습니다 |
| 가운뎃점, 대시, 화살표로 잇는 나열 | 쉼표나 문장으로 잇습니다. 화살표는 `호출 → 결과` 예시에만 씁니다 |
| 코드를 고친 뒤 바로 위 주석 | 아직 맞는지 확인하고 맞지 않으면 고치거나 지웁니다 |

참고: [Google 코드 리뷰 가이드: 주석](https://google.github.io/eng-practices/review/reviewer/looking-for.html#comments),
[Rust 스타일 가이드: 줄 주석 `//`을 블록 주석보다 선호](https://doc.rust-lang.org/style-guide/#comments).

**Incorrect 1 (필드 이름을 옮겨 적기만 합니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/01-incorrect.ts

**Correct 1 (이름에 없는 사실이 없으면 주석을 두지 않습니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/02-correct.ts

**Incorrect 2 (바뀐 경위와 날짜만 있는 괄호를 적습니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/03-incorrect.ts

**Correct 2 (지금 참인 사실에 출처를 붙이고 없어질 사실은 `임시`로 적습니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/04-correct.ts

**Incorrect 3 (낱말을 화살표로 이으면 이유가 문장으로 읽히지 않습니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/05-incorrect.ts

**Correct 3 (원인과 결과를 문장으로 잇습니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/06-correct.ts

**Incorrect 4 (블록 주석과 태그로 선언의 성격을 다시 적습니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/07-incorrect.ts

**Correct 4 (선언의 소개는 지우고 이유만 그 줄 위에 적습니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/08-correct.ts

**Correct (주석 언어가 영어인 프로젝트는 같은 모양을 영어 문장과 대문자 제목으로 씁니다):**

<<< ../examples/docs-write-comments-about-purpose-and-constraints/09-correct.ts
