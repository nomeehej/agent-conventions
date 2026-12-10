# 섹션

이 파일은 Blueprint 설계 문서 컨벤션 규칙의 섹션 순서, 영향도, 설명을 정의합니다.

## 1. Materials and Truth (material)
**TitleKo:** 근거 자료 분석
**Lead:** 근거 자료의 기준 자료표, 항목별 대조, UX로 읽는 Figma, 캡처로 확인하는 응답 모양
**Impact:** CRITICAL
**Description:** 설계 문서에 들어가는 근거 자료는 Figma, 기획 데모, API spec, 코드, 캡처입니다.
무엇이 무엇의 기준인지 먼저 표로 정합니다.
근거 자료가 서로 어긋나는 항목은 종류별 기준으로 확정하거나 질의로 남깁니다.
Figma는 UX 안으로 읽습니다.
응답 모양은 spec이 아니라 캡처로 확인합니다.

## 2. Decisions and Questions (question)
**TitleKo:** 질의와 결정
**Lead:** 화면 설계서의 질의와 프로젝트에 하나인 번호, 선택지와 추천 하나, 남의 답이 필요한 질의만, B 질의의 그림, 제자리 종결
**Impact:** CRITICAL
**Description:** 질의는 그 화면 설계서의 Questions 절에 둡니다.
번호는 프로젝트 안에서 하나로 씁니다.
`questions.md`는 화면별 목록입니다.
질의는 대상 표, 선택지와 추천 하나, 이유 한 줄로 짧게 씁니다.
남의 답이 필요한 질의만 남깁니다.
B 질의에는 영역 표시 그림을 붙입니다.
종결할 때는 질의를 지우지 않고 제자리에서 결정과 결과로 고쳐 씁니다.

## 3. Document Structure (structure)
**TitleKo:** 문서 구성
**Lead:** 다섯 종류 문서, 두 독자 순서, 코드가 정본인 값, 현행 본문과 변경 요청서 분리, 색인 역할의 개요 문서, 여러 화면이 쓰는 공통 명세, 범위와 완료 기준, 역할별 권한, 오류 코드와 문구, 입력 검증, 용어집과 상태 전이, 비기능 제약, 폭별 동작
**Impact:** HIGH
**Description:** 문서는 개요 문서, 공통 명세, 질의 목록, 화면 설계서, 변경 요청서 다섯 종류입니다.
화면 설계서는 요약부(`Overview`, `Scope`, `Plan`, `Questions`) 뒤에 `Screen`, `Structure`, `Check`, `Reference` 장을 둡니다.
그래서 사람은 위를 읽고 구현하는 쪽은 아래까지 읽습니다.
`Scope` 절에 범위와 완료 기준을 적습니다.
사람이 화면에서 승인하는 권한, 입력 검증, 폭별 동작(`Responsive`)은 `Screen` 장에, 응답에서 옮긴 오류 대응은 `Structure` 장에 적습니다.
개요 문서는 역할, 용어집, 상태 전이, 비기능 제약을 한 번만 적습니다.
본문은 늘 현행 내용만 담습니다.
변경은 변경 요청서로 받고 반영 뒤 본문을 고쳐 씁니다.
두 화면 이상이 쓰는 동작은 공통 명세(`shared.md`)에 한 번만 적습니다.

## 4. Writing (writing)
**TitleKo:** 작성 형식
**Lead:** 개조식 한 줄 한 사실, 영어 라벨과 한국어 설명, 줄 끝 출처와 Figma 링크, Mermaid와 text 트리, 영역 표시 그림
**Impact:** HIGH
**Description:** 개조식으로 한 줄에 한 사실만 씁니다.
라벨은 영어, 설명은 한국어로 씁니다.
출처는 줄 끝이나 표의 마지막 칸에 둡니다.
Figma 노드는 아이콘과 번호를 링크로 적습니다.
흐름은 Mermaid, 트리는 주석 단 text 블록, 구역은 영역 표시 그림으로 보여 줍니다.

## 5. Stages and Gates (stage)
**TitleKo:** 구현 계획과 완료 기준
**Lead:** Plan의 차단 표시가 있는 단계 표, 검사 명령으로 보고, 상태 표와 시나리오 표에서 뽑는 검사
**Impact:** HIGH
**Description:** 구현은 화면 설계서의 Plan 절에 준비, 구역, 연동, 검증 단계로 나눕니다.
막는 질의가 있는 단계만 Blocked로 둡니다.
완료는 검사 명령의 결과로 보고하고 Plan 표를 갱신합니다.
검사는 구현 전에 Scenarios 표로 적습니다.
상태 표, Mock 경우 표, `Errors`와 `Validation` 표에는 시나리오 ID 링크를 겁니다.
스크립트는 문서와 테스트 제목을 대조합니다.

## 6. Verification (verify)
**TitleKo:** 인계 전 검증
**Lead:** 인계 전 검사, 옮기고 고칠 때 사실 대조
**Impact:** HIGH
**Description:** 설계 문서를 인계하기 전에 링크, 번호, 추천, 문체를 검사합니다.
문체를 바꾸거나 절을 옮길 때는 옛 판과 사실을 대조합니다.
