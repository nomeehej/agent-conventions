# 섹션

이 파일은 주석 컨벤션 규칙의 섹션 순서, 영향도, 설명을 정의합니다.

## 1. Where Boxes Go (place)
**TitleKo:** 상자를 두는 자리
**Lead:** 상자에만 쓰는 주석, 선언 위의 상자, 상수 묶음의 상자, 컴포넌트와 긴 service의 구획마다 두는 상자
**Impact:** HIGH
**Description:** 주석은 상자에만 쓰고, 상자는 선언의 바로 위에 둡니다.
함수, 컴포넌트, 훅, 타입에는 상자가 있고 파일의 상수는 상자 하나에 모읍니다.
컴포넌트와 훅의 본문에는 상태, 조회, 조회 결과, 핸들러, 화면의 구획마다 상자를 하나씩 둡니다.
트랜잭션이 있는 긴 service의 본문에는 조회, 저장, 후속, 결과의 구획마다 상자를 하나씩 둡니다.

## 2. Shape of a Box (shape)
**TitleKo:** 상자의 모양과 너비
**Lead:** 제목, 이름 줄, 태그 줄의 차례, 140열, 이름 하나에 한 줄
**Impact:** HIGH
**Description:** 상자는 제목, 이름 줄, 태그 줄의 차례로 적습니다.
이름마다 한 줄을 두고, 한 줄은 들여 쓴 칸을 포함해 140열까지입니다.

## 3. Tags (tag)
**TitleKo:** 태그
**Lead:** 일곱 태그와 차례, 기록을 가리키는 `@ref`, 예외의 근거, 호출과 결과의 예시
**Impact:** HIGH
**Description:** 하는 일, 제약, 주의, 예외는 문장으로 풀지 않고 태그 한 줄로 적습니다.
기록에 있는 설명은 다시 적지 않고 ID로 가리킵니다.

## 4. Notation (notation)
**TitleKo:** 부연 표기
**Lead:** 단위, 기본값, 범위, 형식을 줄의 끝에 적는 대괄호
**Impact:** MEDIUM
**Description:** 단위, 기본값, 범위, 형식은 문장으로 쓰지 않고 줄의 끝에 대괄호로 적습니다.

## 5. Sentences (sentence)
**TitleKo:** 문장
**Lead:** 동작과 화면 상태를 적는 문장, 주석의 언어와 이름 표기
**Impact:** HIGH
**Description:** 함수는 하는 일을 동사로 적고, 화면은 상태를 조건으로 적습니다.
사물과 유저를 행위자로 쓰지 않고 개발 문서의 낱말을 씁니다.

## 6. What to Leave Out (omission)
**TitleKo:** 적지 않는 것
**Lead:** 프레임워크가 하는 일, 코드로 보이는 동작, 바뀐 경위
**Impact:** HIGH
**Description:** 코드와 프레임워크의 지식으로 알 수 있는 내용은 적지 않습니다.
주석 없이 코드를 잘못 고칠 사실만 주의로 남깁니다.

## 7. CSS (css)
**TitleKo:** CSS 파일의 상자
**Lead:** 파일 맨 위의 상자 하나와 오른쪽 끝을 맞춘 닫는 기호
**Impact:** HIGH
**Description:** CSS 파일의 주석은 맨 위의 상자 하나에 모으고 클래스마다 한 줄을 적습니다.

## 8. Tests (test)
**TitleKo:** 테스트 파일
**Lead:** 테스트의 본문에 두는 단계 함수와 지원 파일의 상자
**Impact:** MEDIUM
**Description:** 테스트의 본문에는 주석 대신 단계 함수를 두고, 지원 파일은 다른 파일과 같은 상자를 씁니다.

## 9. Tooling (tooling)
**TitleKo:** 검사
**Lead:** 상자를 검사하고 열을 맞추는 스크립트
**Impact:** MEDIUM
**Description:** 상자의 자리와 모양은 스크립트가 검사하고, 문장은 리뷰에서 확인합니다.
