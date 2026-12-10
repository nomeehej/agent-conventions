---
title: Run the Checks Before Handing Over
titleKo: 인계 전 문서 검사
impact: HIGH
impactDescription: 깨진 링크, 겹친 번호, 추천 없는 질의, 서술 어미가 남은 문서를 사람에게 인계하지 않게 합니다
appliesWhen:
  - 설계 문서 작업을 마무리하거나 인계할 때
  - 설계 문서를 고친 뒤 완료로 보고할 때
requiredOnCompletion: true
tags: verify, links
---

## Run the Checks Before Handing Over

**Impact: HIGH (깨진 링크, 겹친 번호, 추천 없는 질의, 서술 어미가 남은 문서를 사람에게 인계하지 않게 합니다)**

문서를 인계하기 전에 아래 검사를 전부 돌리고 결과를 보고에 싣습니다.

### 구성

| 검사 | 기준 |
| --- | --- |
| 링크 | 없는 문서, 없는 그림, 없는 제목 앵커 0 |
| 문서 색인 | 설계 폴더의 문서마다 `README.md`가 링크함 |
| 질의 꼴 | 접기마다 제목 줄과 빈 줄, 닫는 줄이 있음. 질의 번호가 겹치지 않고 제목 줄이 굵은 번호로 시작해 고정 상태로 끝남 |
| 추천 하나 | `Option` 표가 있는 질의마다 `img/star.svg` 정확히 하나 |
| 서술 어미 | 표 밖에서 `다`로 끝나는 줄 0. 흐름도 라벨 포함. `Copy`, `Scenarios` 표의 원문은 표 안이라 제외 |
| 열린 질의 수 | 화면 설계서 `Questions` 첫 줄의 열린 수 = 그 문서의 열린 질의 수 = `questions.md` 목록 표의 열린 번호 |
| 표 칸 수 | 머리와 칸 수가 다른 행 0 |
| 시나리오 | 화면마다 `check-scenarios.mjs <문서> <테스트 폴더>` 통과 |
| 눈 확인 | 바꾼 절을 GitHub 화면이나 Markdown 미리보기에서 직접 밝은 테마와 어두운 테마로 열어 봄. 브라우저를 쓸 수 없는 실행이면 `눈 확인 못 함`과 사람이 열 절 이름을 보고에 남김 |

### 유의 사항

- 위 표의 앞 일곱 검사(링크부터 표 칸 수까지)는 `script/blueprint/check-docs.mjs` 한 번으로 돌립니다.
- 검사 통과는 링크와 꼴이 멀쩡하다는 뜻이지 사실이 맞다는 근거가 아닙니다. 사실 대조는 따로 합니다.

### 관련 규칙

- `stage-derive-checks-from-state-tables`: 시나리오 검사 스크립트

참고: [Write the Docs: 코드로서의 문서](https://www.writethedocs.org/guide/docs-as-code/).

**Incorrect 1 (검사 없이 정리했다고 인계합니다):**

<<< ../examples/verify-run-the-checks-before-handing-over/01-incorrect.markdown

**Correct 1 (검사 명령과 출력으로 인계합니다):**

<<< ../examples/verify-run-the-checks-before-handing-over/02-correct.markdown

**Correct (일곱 검사를 한 번에 돌리는 스크립트입니다. 프로젝트의 `script/blueprint/`에 복사합니다):**

<<< ../examples/verify-run-the-checks-before-handing-over/03-correct.mjs
