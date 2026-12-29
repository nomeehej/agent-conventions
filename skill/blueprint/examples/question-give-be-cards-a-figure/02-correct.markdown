### usage-no-limit

> 총 발급 수량이 없는 쿠폰의 사용 현황은 어떻게 표시합니까?

![Figma 12-08의 쿠폰 표 사용 현황 칸](img/coupon-list/question-usage-no-limit.png)

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | BE |
| 상태 | Waiting on BE |
| Fallback | A |
| 차단 단계 | 없음 |
| 영향 범위 | [Coupons table](#coupons-table) 3번 사용 현황 |
|  | [Rules](#rules)의 사용 현황 |
| 현재 값 | `quantity`. 응답 캡처에서 `VIP-LEGACY` 행의 값이 `null` |
| 추천 사유 | 응답에 `null`인 쿠폰 존재. 서버 수정 없이 표시 가능 |
| 근거 | 응답 캡처 `capture-coupons.json` 2026-12-03 |
|  | spec `openapi-coupons.yaml` 12-01의 `Coupon` |

**선택지**

| 선택지 | 답변 | FE 변경 사항 |
| --- | --- | --- |
| A (추천) | 총 발급 수량이 없음 = 제한 없는 쿠폰 | `사용 수 / 제한 없음`으로 표시 |
| B | 총 발급 수량이 없음 = 서버 오류. BE가 값을 채워 전송 | 없음. spec의 정수 유지 |
