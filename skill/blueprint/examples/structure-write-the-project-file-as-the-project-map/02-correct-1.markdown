# 쿠폰 콘솔 프로젝트 설계서

**문서 정보**

| 항목 | 내용 |
| --- | --- |
| 프로젝트 | 쿠폰 콘솔 (coupon-console) |
| 상태 | Design |
| 작성일 | 2026-12-02 |
| 개정일 | 2026-12-08. 이력은 [Revisions](#revisions) |
| 근거 자료 | Figma 12-08, spec 12-01, 응답 캡처 12-03, 전달문 12-01 |

**목차**

- [Overview](#overview): 화면 목록
  - [Routes](#routes): 라우트 트리와 공통 틀
- [Questions](#questions): 프로젝트 전체에 걸친 질의와 결정
  - [list-state-in-url](#list-state-in-url): 개발 결정. 목록 조건을 주소에 두는 방식
- [Domain](#domain): 역할, 용어, 상태 전이, 제약
  - [Roles](#roles): 역할과 담당 업무
  - [Glossary](#glossary): 도메인 용어와 코드 이름
  - [Lifecycle](#lifecycle): 쿠폰 상태와 상태 전이
  - [Constraints](#constraints): 데이터 규모, 지원 환경, 성능 목표, 보안 조건
- [Shared](#shared): 두 화면 이상이 쓰는 동작
  - [Navigation](#navigation): 화면 사이 이동
  - [Errors](#errors): 공통 오류의 반응과 화면 문구
  - [Format](#format): 날짜와 숫자 표기
- [Structure](#structure): 코드 구성의 기준
  - [Data and API](#data-and-api): spec 판, 생성 명령, 응답 캡처, 호출 endpoint
  - [Tests](#tests): 테스트 폴더와 층
  - [Conventions](#conventions): 적용 skill과 프로젝트 예외
- [Reference](#reference): 근거 자료의 기준 범위와 개정 이력
  - [Materials](#materials): 자료별 기준 범위, 자료 간 불일치 시 기준
  - [Revisions](#revisions): 개정 일자, 근거, 변경 내용
