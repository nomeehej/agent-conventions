---
title: Put Units and Ranges in Brackets
titleKo: 단위와 범위의 대괄호 표기
impact: MEDIUM
impactDescription: 단위와 기본값을 줄의 끝에서 바로 찾습니다
appliesWhen:
  - 이름 줄에 단위, 기본값, 범위, 문자열의 형식을 적을 때
  - 단위가 있는 상수나 필드의 이름을 정할 때
requiresSelected: shape-write-one-name-on-one-row
tags: comments, units
---

## Put Units and Ranges in Brackets

**Impact: MEDIUM (단위와 기본값을 줄의 끝에서 바로 찾습니다)**

단위, 기본값, 범위, 형식은 문장으로 쓰지 않고 이름 줄의 끝에 대괄호로 적습니다.
단위를 이름에 넣을 수 있으면 이름에 넣고 표기를 쓰지 않습니다.
호출하는 코드에서도 단위가 보이기 때문입니다.

| 표기 | 적는 내용 | 예 |
| --- | --- | --- |
| `[unit: …]` | 단위 | `[unit: sec]`, `[unit: px]` |
| `[default: …]` | 값이 없는 경우에 쓰는 값 | `[default: 20]` |
| `[range: …]` | 값의 범위 | `[range: 1-100]` |
| `[format: …]` | 문자열의 형식 | `[format: yyyy-mm-dd]` |

- 단위는 `ms`, `sec`, `min`, `hour`, `day`, `px`, `byte`, `micro USD`로 적습니다.
- 표기는 이름에 단위를 넣을 수 없는 값에 씁니다. 예: 유니언의 리터럴, 외부 API의 필드.
- 코드에 있는 기본값은 적지 않습니다. 서버처럼 다른 곳에서 정하는 기본값만 적습니다.
- 둘 이상이면 위 표의 차례로 한 칸씩 띄워 적습니다.
- CSS 클래스의 구성을 설명하는 크기와 간격은 문장에 적습니다. `css-put-one-box-at-the-top-of-the-file`이 정합니다.

참고: [Google AIP-141: 단위를 이름의 접미사로 적는 수량](https://google.aip.dev/141).

**Incorrect 1 (단위, 범위, 기본값, 형식을 문장으로 적습니다):**

<<< ../examples/notation-put-units-and-ranges-in-brackets/01-incorrect.ts

**Correct 1 (줄의 끝에 대괄호로 적습니다):**

<<< ../examples/notation-put-units-and-ranges-in-brackets/02-correct.ts

**Incorrect 2 (이름에 넣을 수 있는 단위를 표기로 적습니다):**

<<< ../examples/notation-put-units-and-ranges-in-brackets/03-incorrect.ts

**Correct 2 (단위를 이름에 넣습니다):**

<<< ../examples/notation-put-units-and-ranges-in-brackets/04-correct.ts
