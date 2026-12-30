# 섹션

이 파일은 서버 컨벤션 규칙의 섹션 순서, 영향도, 설명을 정의합니다.

## 1. Modules and Files (module)
**TitleKo:** 모듈과 파일의 자리
**Lead:** 개념을 먼저 나누는 폴더, 모듈 바로 아래의 파일과 역할 폴더, 새 파일의 자리를 정하는 순서, service와 query의 이름
**Impact:** HIGH
**Description:** 서버 코드를 제품의 개념으로 먼저 묶고 모듈 안에서 역할 폴더로 나눕니다.
새 파일의 자리는 의존하는 것을 차례로 물어 하나로 정합니다.

## 2. Layers and Imports (layer)
**TitleKo:** 층과 가져오기
**Lead:** 네 층이 맡는 일, 아래로만 흐르는 가져오기, 순수 함수에 모으는 판단, 오래 쓰는 객체의 수명
**Impact:** CRITICAL
**Description:** 코드를 의존하는 것에 따라 route, service, query, function으로 나눕니다.
가져오기는 아래로만 가고 업무의 판단은 순수 함수에 둡니다.
상태를 가진 객체는 진입 파일에서 한 번 만들어 넘깁니다.

## 3. HTTP Boundary (route)
**TitleKo:** HTTP 경계
**Lead:** 핸들러가 하는 일, 요청 스키마, 응답 필드, 오류의 모양, 접근 범위, 계약의 위치, API 문서의 글
**Impact:** CRITICAL
**Description:** 핸들러는 HTTP를 읽고 옮기기만 합니다.
요청은 스키마가 거르고, 응답은 필드를 하나씩 적고, 오류는 한 모양으로 답합니다.
주소마다 누가 부를 수 있는지 적습니다.
계약은 핸들러 바로 앞에 적습니다.
API 문서에는 한 사실을 한 곳에만 적습니다.

## 4. Business Actions (service)
**TitleKo:** 업무 동작
**Lead:** 동작 하나의 범위, 돌려주는 거절과 던지는 오류, 트랜잭션과 잠금, 바깥 호출의 자리, 인자의 순서와 시각, 본문의 차례
**Impact:** CRITICAL
**Description:** service 하나가 업무 동작 하나를 후속 처리까지 맡습니다.
본문은 조회, 저장, 후속, 결과의 차례로 적습니다.
트랜잭션 안에서 잠그고, 읽고, 판단하고, 씁니다.
바깥 호출은 트랜잭션 밖에 둡니다.

## 5. Database (database)
**TitleKo:** 쿼리와 표
**Lead:** 판단 없는 query, SQL 조각, 표의 주인, DB 제약, 단계로 나눈 표 변경
**Impact:** HIGH
**Description:** query는 행만 다루고 표마다 주인 모듈이 하나입니다.
늘 참이어야 하는 조건은 DB의 제약으로 지킵니다.
표의 변경은 앞 버전의 코드와 함께 도는 단계로 나눕니다.

## 6. Entry and Operation (entry)
**TitleKo:** 조립과 실행
**Lead:** `app.ts`와 `main.ts`, 타이머와 스크립트, 오류 로그
**Impact:** HIGH
**Description:** 앱을 조립하는 파일과 프로세스를 시작하는 파일을 나눕니다.
처리하지 못한 오류는 바깥 경계에서 한 번만 남깁니다.

## 7. Tooling (tooling)
**TitleKo:** 자동 검사
**Lead:** 층을 막는 린트, 줄어들기만 하는 예외 목록
**Impact:** HIGH
**Description:** 층의 규칙을 린트로 막고 도구가 보지 못하는 것을 리뷰에 남깁니다.
이미 있는 서버는 예외 파일의 목록을 줄여 가며 옮깁니다.
