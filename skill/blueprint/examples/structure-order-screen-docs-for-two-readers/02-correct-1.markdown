# 쿠폰 목록 화면 설계서

**문서 정보**

| 항목 | 내용 |
| --- | --- |
| 화면 | 쿠폰 목록 (coupon-list) |
| 경로 | `coupons` |
| 상태 | Design |
| 작성일 | 2026-12-02 |
| 개정일 | 2026-12-09. 이력은 [Revisions](#revisions) |
| 근거 자료 | Figma 12-08, spec 12-01, 응답 캡처 12-03, 전달문 12-01과 12-08 |

**목차**

- [Overview](#overview): 화면의 주요 기능과 화면 구성
- [Scope](#scope): 구현 범위, 제외 범위, 완료 기준
- [Plan](#plan): 구현 단계의 순서, 단계별 검사 명령, 현재 상태
  - [Follow-up](#follow-up): 구현 후 확인 사항
  - [Expected from BE](#expected-from-be): BE 확정 전에 FE가 제안한 내용
- [Questions](#questions): 답변이 필요한 질의와 답변 결과
  - [usage-no-limit](#usage-no-limit): 미결 질의. 총 발급 수량이 없는 쿠폰의 사용 현황
  - [status-default](#status-default): 미결 질의. 상태 선택의 기본값
  - [expired-in-list](#expired-in-list): 답변 완료 질의. 만료 쿠폰의 기본 목록 표시 여부
- [Screen](#screen): 화면에서 확인하는 사항
  - [Filter bar](#filter-bar): 조건 줄의 구성 요소와 동작
  - [Coupons table](#coupons-table): 쿠폰 표의 구성 요소와 동작
  - [Loading, empty and errors](#loading-empty-and-errors): 대기, 빈 값, 실패 시의 화면
  - [Permissions](#permissions): 역할별 표시 항목과 가능 동작, 권한 미보유 시의 화면
  - [Copy](#copy): 화면 문구의 원문. 오류 문구와 권한 문구는 제외
- [Structure](#structure): 코드로 구현하는 사항
  - [Reuse](#reuse): 기존 부품과 사용 위치
  - [Data and API](#data-and-api): 호출 endpoint, 요청 값, 응답 필드, mock
  - [Errors](#errors): 응답 코드별 반응과 화면 문구
  - [State](#state): 주소에 두는 상태 키
  - [Rules](#rules): 표기 및 계산 규칙과 해당 코드 이름
  - [Tree](#tree): 화면 폴더의 파일 구성
- [Check](#check): 구현 전에 정하는 완료 기준
  - [Scenarios](#scenarios): 테스트 파일별 시나리오
- [Reference](#reference): 설계의 근거 자료와 개정 이력
  - [Sources](#sources): 자료 간 불일치 항목과 채택 결과, 참조 자료, 그림 재생성 명령
  - [Revisions](#revisions): 개정 일자, 근거, 변경 내용
