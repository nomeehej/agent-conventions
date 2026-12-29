관리자 콘솔의 쿠폰 관리 기능을 blueprint 규칙대로 설계한 설계서 한 벌입니다.
기능, 화면, 근거 자료는 모두 가상입니다.
화면은 쿠폰 목록과 쿠폰 등록 둘이고 코드는 없습니다.

## 파일과 읽는 순서

1. [project.md](docs/design/project.md). 프로젝트 설계서. 화면 목록, 역할, 용어, 상태 전이, 공통 동작, 기준 자료표
2. [coupon-list.md](docs/design/coupon-list.md). 쿠폰 목록 화면 설계서
3. [coupon-form.md](docs/design/coupon-form.md). 쿠폰 등록 화면 설계서

설계서는 Markdown 파일입니다.
GitHub나 편집기의 미리 보기로 열면 표, 링크, 흐름, 그림이 함께 보입니다.
그림은 `docs/design/img/<화면>/`에 있습니다.

## 검사

저장소 루트에서 검사 스크립트를 폴더에 돌립니다.
미결 질의, Fallback 표시, 단계 상태를 파일마다 요약하고 문제가 있으면 종료 코드 1로 끝납니다.

```bash
node skill/blueprint/check.mjs skill/blueprint/sample/docs/design
```

## 근거 자료

설계서는 [근거 자료](materials/README.md)를 받아 썼습니다.
실제 프로젝트의 자료를 실을 수 없어서 대체품을 만들었습니다.

- 전달문 12-01과 12-08
- 쿠폰 endpoint만 발췌한 API spec
- 지어낸 API 응답 캡처
- Figma 프레임 대신 그린 SVG 와이어프레임. 프레임 이름과 노드 id는 Figma와 같은 꼴
