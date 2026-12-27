---
title: Record Boundaries in the Project Contract
titleKo: 프로젝트 계약의 테스트 층별 실행 방법과 없는 층 기록
impact: MEDIUM
impactDescription: 공통 규칙이 프로젝트에 맡긴 선택을 한곳에서 찾을 수 있고, 없는 층이 있는 것처럼 보고되지 않습니다
appliesWhen:
  - 프로젝트 문서에 테스트 층, 러너, 명령, mock 경계, 예외를 적거나 바꿀 때
  - 테스트 층을 새로 두거나 없앨 때
tags: testing, scope, documentation
---

## Record Boundaries in the Project Contract

**Impact: MEDIUM (공통 규칙이 프로젝트에 맡긴 선택을 한곳에서 찾을 수 있고, 없는 층이 있는 것처럼 보고되지 않습니다)**

프로젝트 문서에 층마다 파일 이름, 실행 환경, 러너, 명령을 적습니다.
두지 않는 층은 없다고 적고, 그래서 테스트가 보증하지 않는 것을 함께 적습니다.

| 항목 | 내용 |
| --- | --- |
| 층마다 | 파일 이름, 실행 환경(Node, 흉내 낸 DOM, 실제 브라우저), 러너와 project, 실행 명령 |
| mock 모드의 앱을 띄우는 방법 | 빌드와 서버 명령, service worker를 막는 project(`network-share-handlers-across-browser-and-node`) |
| 진짜와 대체의 경계 | 층마다 실제로 실행하는 것과 mock이 응답하는 것(`network-state-real-and-mocked-system-boundaries`) |
| 부품의 직접 조회 | 부품이 서버를 직접 조회하는지, 조회한다면 부품 테스트가 쓰는 mock API |
| 브라우저 사례의 까닭 | 같은 경계를 브라우저 없는 환경에서도 테스트하면 까닭의 목록과 표시 이름, 표시가 빠진 사례를 막는 검사(`scope-state-why-a-case-needs-a-browser`) |
| 예외 목록 | Playwright로 여는 부품의 이름과 이유(`scope-assign-one-runner-to-each-boundary`), 일부 테스트만 DB 서버를 띄우면 그 테스트의 이름과 이유(`server-run-the-owned-database-for-real`) |
| 파일 사이의 격리 | 격리를 끈 project가 있으면 그 이름, 따로 격리한 파일과 이유, 순서를 섞은 실행의 횟수(`data-isolate-and-restore-test-state`) |
| 기존 사례의 정리 | 끝난 migration과 없앤 기능의 사례를 두는 기한, 사례 대조표와 함께 쓰는 증거 목록의 자리(`case-judge-existing-cases-with-evidence`) |
| 없는 층 | 없는 층과, 그래서 테스트가 보증하지 않는 것 |
| 시각 비교 | 시각 비교를 두는지, 둔다면 어느 층 하나에 두는지(`baseline-align-visual-environment-and-matcher-options`) |

`scope-place-tests-by-owner-and-separate-runner-globs`대로 폴더 번호, 케이스 ID, 별칭,
실제 폴더 이름은 프로젝트 문서가 정합니다.
이 규칙은 그 문서에서 빠지면 안 되는 항목을 정합니다.

**Incorrect 1 (층의 이름만 적고 무엇이 실행되는지와 없는 층을 적지 않습니다):**

<<< ../examples/scope-record-boundaries-in-the-project-contract/01-incorrect.txt

**Correct 1 (층마다 파일, 러너, 명령, 대체한 경계를 적고 없는 층을 밝힙니다):**

<<< ../examples/scope-record-boundaries-in-the-project-contract/02-correct.txt

**Correct (부품과 화면을 흉내 낸 DOM과 브라우저로 나눈 프로젝트는 환경과 까닭의 표시도 적습니다):**

<<< ../examples/scope-record-boundaries-in-the-project-contract/03-correct.txt
