## Errors

조회 실패는 표 자리만 바뀜. 401과 네트워크 끊김은 [Shared](../shared.md#errors)의 반응과 글.

| Endpoint | Status or code | Reaction | Copy | Check |
| --- | --- | --- | --- | --- |
| `GET /api/orders` | 400 | 조건 팝오버를 열고 서버가 가리킨 칸에 오류 표시 | 입력한 조건을 확인해 주세요. | [ORD-013](#test-ord-013) |
| `GET /api/orders` | 403 | 표 자리에 권한 없음 화면. [Without permission](#permissions) | [Without permission](#permissions)의 글 | [ORD-014](#test-ord-014) |
| `GET /api/orders` | 5xx | 표 자리만 다시 시도. 조건 팝오버는 유지 | 주문을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요. | [ORD-015](#test-ord-015) |
