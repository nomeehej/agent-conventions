---
name: 근거 자료
label: 견본의 입력. 전달문, API spec 발췌, 응답 캡처, Figma 대체 그림
---

설계서를 쓰기 전에 받은 근거 자료입니다.
모두 견본용으로 지어낸 내용입니다.

| Material | Version | Content |
| --- | --- | --- |
| [전달문 12-01](delivery-note-1201.md) | 2026-12-01 | 범위, 환경, 역할, 쿠폰 상태, 목록과 등록 규칙, 문구 |
| [전달문 12-08](delivery-note-1208.md) | 2026-12-08 | Figma 12-08 수정 네 가지 |
| [openapi-coupons.yaml](openapi-coupons.yaml) | 2026-12-01, 커밋 `b7c41d9e` | 쿠폰 목록과 등록 endpoint 발췌 |
| [capture-coupons.json](capture-coupons.json) | 2026-12-03 | BE dev server의 `GET /api/coupons?page=1&size=5` 응답 |
| 10-01 쿠폰 목록 | 12-08 판 | Figma 프레임 대체 그림 |
| 10-02 쿠폰 등록 | 12-08 판 | Figma 프레임 대체 그림 |

spec에는 쿠폰 상태를 바꾸는 endpoint가 없습니다.
전달문은 그 API를 BE가 준비 중이라고 적었습니다.

## Figma 대체 그림

프레임 이름은 Figma와 같게 붙였습니다.
SVG 와이어프레임이라 실제 시각 디자인과 다릅니다.
설계서는 구성 요소 표의 `Figma` 칸에 노드 id를 적습니다.
노드 id `20:112`는 이 그림을 `#node-20-112`로 열면 빨간 테두리로 보입니다.

### 10-01 쿠폰 목록

![10-01 쿠폰 목록](<10-01 쿠폰 목록.svg>)

### 10-02 쿠폰 등록

![10-02 쿠폰 등록](<10-02 쿠폰 등록.svg>)
