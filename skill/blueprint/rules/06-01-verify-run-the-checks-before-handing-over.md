---
title: Run the Checks Before Handing Over
titleKo: 인계 전 설계서 검사
impact: HIGH
impactDescription: 이어지지 않는 링크, 칸이 어긋난 표, 추천 없는 질의, 표를 되풀이하는 설명이 남은 설계서를 사람에게 넘기지 않게 합니다
appliesWhen:
  - 설계서 작업을 마무리하거나 인계할 때
  - 설계서를 고친 뒤 완료로 보고할 때
requiredOnCompletion: true
tags: verify, check-script, handover
---

## Run the Checks Before Handing Over

**Impact: HIGH (이어지지 않는 링크, 칸이 어긋난 표, 추천 없는 질의, 표를 되풀이하는 설명이 남은 설계서를 사람에게 넘기지 않게 합니다)**

설계서를 넘기기 전에 검사 스크립트와 손으로 하는 검사를 모두 하고 명령과 결과를 보고에 싣습니다.
스크립트 통과는 배치와 링크가 맞다는 뜻이지 사실이 맞다는 근거가 아닙니다.

### 스크립트 검사

blueprint skill 폴더의 `check.mjs`로 설계서 폴더를 검사합니다.
Node 내장 모듈만 쓰므로 설치할 패키지는 없습니다. 경로는 skill을 설치한 위치에 맞춥니다.
명령은 `node skill/blueprint/check.mjs docs/design` 하나입니다.
파일마다 미결 질의, Fallback 표시, 단계 상태를 요약하고 문제가 있으면 종료 코드 1로 끝납니다.

| 검사 대상 | 찾는 문제 |
| --- | --- |
| 링크 | 없는 절, 파일, 그림을 가리키는 링크, 절 이름과 다른 링크 글자, 주소가 없는 `[이름]`, 대체 글이 없는 그림 |
| 제목 | 첫 줄에 하나가 아닌 `#` 제목, `####`부터의 제목, 번호가 붙은 제목, 겹친 절 이름과 질의 id, `목차`와 본문 제목의 불일치 |
| 표 | 이름 줄이 없는 표, 표 머리와 칸 수가 다른 행, 값도 `-`도 없는 칸, 앞뒤에 빈 줄이 없는 표 |
| 문법 | 닫지 않았거나 언어나 이름 줄이 없는 코드 블록, HTML 태그, 가로줄, 취소선으로 그려지는 물결표, 줄 끝 공백 |
| 질의 | 닫힌 질의나 없는 카드를 가리키는 `Fallback [id](#id)`, Fallback 행이 있는데 본문에 `Fallback [id](#id)` 표시가 없는 미결 질의 |
| 시나리오 | 겹친 시나리오 ID, `Scenarios`에 없는 시나리오 ID |
| 단계 | 선행 단계가 `Done`이 아닌데 `Ready`인 단계 |

종료 코드가 0이 될 때까지 고칩니다.
Fallback 행이 없는 미결 질의는 단계를 막는 질의라 문제가 아니라 요약의 미결 질의로 찍힙니다.
그 질의 id와 막는 단계를 보고에 적습니다.
`check.mjs`가 없으면 위 표의 문제를 손으로 찾고 보고에 `check.mjs 없음`과 확인한 항목을 적습니다.

### 손으로 하는 검사

| 검사 | 기준 |
| --- | --- |
| 사실 대조 | 바꾼 절의 값을 `Sources`의 근거 자료와 대조. 화면 이름, 문구, 필드, 노드 id, 수치가 근거 자료와 같음 |
| 추천 하나 | `선택지` 표가 있는 미결 카드마다 `(추천)` 정확히 하나 |
| 그림과 흐름 | 미리 보기에서 Mermaid 흐름이 그려지고 구역 그림의 번호가 구성 요소 표와 같음. 미리 보기를 쓸 수 없으면 그 사실을 보고에 적음 |
| 문체 | 이름 줄, 표 머리, 항목 이름은 행정 문체의 명사구. 문단은 합니다체. 표 칸은 `-함`, `-음`, `-됨`으로 끝내지 않음. 가운뎃점과 줄표 없음 |
| 설명 | 제목이나 표를 되풀이하는 문장, 표를 소개만 하는 문장, 형식의 약속을 풀이하는 문장 없음 |
| 시나리오 | 테스트 제목과 `Scenarios`의 `[ID] 문장`이 같음. `stage-derive-checks-from-state-tables` |

참고: [Write the Docs: 코드로서의 문서](https://www.writethedocs.org/guide/docs-as-code/).

**Incorrect 1 (검사 없이 정리했다고 인계합니다):**

<<< ../examples/verify-run-the-checks-before-handing-over/01-incorrect.markdown

**Correct 1 (스크립트 명령과 결과, 손으로 한 검사의 결과로 인계합니다):**

<<< ../examples/verify-run-the-checks-before-handing-over/02-correct.markdown
