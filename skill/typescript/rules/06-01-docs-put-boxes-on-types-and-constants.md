---
title: Put Comment Boxes on Types and Constants
titleKo: 주석을 두는 세 위치와 상자 모양
impact: MEDIUM
impactDescription: 이름으로 알 수 없는 사실만 남아 읽을 주석이 적고 코드 줄과 섞이지 않습니다
appliesWhen:
  - 주석을 추가하거나 옮길 때
  - 타입, `interface`, 스키마, `const` 묶음, 공용 값 함수를 추가, 변경할 때
  - 제외: 외부, 생성된, 읽기 전용, 공용 형태를 그대로 쓰거나 반환 타입이 익명으로 추론되는 경우
requiresSelected: docs-write-comments-about-purpose-and-constraints
tags: docs, comments, types
---

## Put Comment Boxes on Types and Constants

**Impact: MEDIUM (이름으로 알 수 없는 사실만 남아 읽을 주석이 적고 코드 줄과 섞이지 않습니다)**

주석은 아래 세 위치에만 두고, 적을 것이 없으면 두지 않습니다.
코드에 이미 있는 내용을 옮긴 주석은 코드를 고칠 때마다 함께 고쳐야 하기 때문입니다.

### 판단 기준

| 위치 | 모양 | 적는 내용 |
| --- | --- | --- |
| 타입, 스키마, `const` 묶음 위 | 상자 | 이름과 타입만 봐서는 모르는 사실. 비슷한 이름의 차이, 비어 있을 때의 뜻, 단위, 범위 |
| 코드 한 줄이나 선언 하나 위 | `//` 두 줄까지 | 지우면 코드를 잘못 고치게 될 이유. 업무 규칙, 외부 제약, 순서, 규칙이 허용한 예외 |
| 공용 값 함수 위 | `// 호출 → 결과` 두 줄에서 네 줄 | 경계값이 든 예시 |

함수, 컴포넌트, 훅의 소개와 본문의 단계, 데이터 흐름, 화면 구역은 주석으로 적지 않습니다.
이름과 빈 줄로 드러냅니다.
`// biome-ignore` 같은 도구 지시는 그 도구가 정한 꼴로 둡니다.

### 상자 모양

| 부분 | 기준 |
| --- | --- |
| 위아래 줄 | `// ` 뒤 대시 88개로 91칸입니다 |
| 제목 | 첫 줄입니다. 무엇의 표인지 명사구로 적습니다 |
| 빈 `//` 줄 | 제목 뒤에 하나만 둡니다 |
| 이름 줄 | 들여 쓰지 않고 이름과 설명을 한 줄에 둡니다. 설명은 가장 긴 이름 뒤 두 칸에서 시작합니다 |
| 이어지는 줄 | 91칸(한글 2칸)을 넘는 설명은 설명이 시작하는 칸에 맞춰 이어 씁니다 |
| 차례 | 코드의 차례와 같습니다. 여러 이름에 걸친 `undefined`, `제약`, `예외`, `임시`는 그 뒤에 이름 줄로 적습니다 |
| 앞뒤 | 위에 빈 줄 하나를 두고 바로 아래에 코드를 둡니다 |

### 유의 사항

- 상자에는 적을 사실이 있는 이름만 적습니다. 타입의 필드 사이에는 주석을 두지 않습니다.
- 적을 사실이 하나뿐이면 상자 대신 `//`로 적습니다.
- 문장 사이의 `//` 앞에는 빈 줄 하나를 둡니다. 객체의 속성 사이에는 두지 않습니다.
- 외부, 생성된 타입에 상자를 달려고 지역 별칭을 만들지 않습니다.
- 공용 값 함수는 여러 곳이 부르는 포매터, 파서, 변환 함수입니다.
  예시 하나 이상은 0, 빈 값 같은 경계값이고 단위 테스트에도 같은 값을 둡니다.
  구현이 바뀌어 예시가 틀리면 테스트가 먼저 실패합니다.
- 프레임워크 문법 안의 위치는 프레임워크 규칙이 정합니다.

참고: [Google TypeScript 가이드: 겹치는 주석](https://google.github.io/styleguide/tsguide.html#redundant-comments),
[Go 블로그: 테스트로 실행되는 예시](https://go.dev/blog/examples),
[Black 문서: 기본 줄 길이 88](https://black.readthedocs.io/en/stable/the_black_code_style/current_style.html).

**Incorrect 1 (필드 사이에 주석을 섞고 이름으로 아는 것까지 적습니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/01-incorrect.ts

**Correct 1 (이름과 타입으로 모르는 것만 타입 위 상자에 모읍니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/02-correct.ts

**Incorrect 2 (상수마다 상자를 따로 붙입니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/03-incorrect.ts

**Correct 2 (상수 묶음 위 상자 하나에 이름과 설명을 맞춰 적습니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/04-correct.ts

**Incorrect 3 (함수 소개와 단계 번호가 코드를 옮겨 적기만 합니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/05-incorrect.ts

**Correct 3 (지우면 순서와 조건을 잘못 고치게 될 이유만 그 줄 위에 남깁니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/06-correct.ts

**Incorrect 4 (공용 값 함수의 소개만 있어 반올림과 빈 값의 결과가 보이지 않습니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/07-incorrect.ts

**Correct 4 (경계값을 포함한 예시만 두고 단위 테스트에도 같은 값을 둡니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/08-correct-1.ts

<<< ../examples/docs-put-boxes-on-types-and-constants/08-correct-2.test.ts

**Correct (사실이 하나면 상자 대신 `//` 한 줄로 적습니다):**

<<< ../examples/docs-put-boxes-on-types-and-constants/09-correct.ts
