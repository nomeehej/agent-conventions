---
layer: full
readWhen: BE 카드나 그림을 만들 때, 사용자가 질의의 뜻을 모를 때
---

# BE 질의 카드의 화면 그림 첨부

답변자가 BE인 카드는 화면에 보이는 이름으로 묻고 질문 줄 바로 아래에 영역 표시 그림을 둡니다.
spec에 없는 endpoint, 필드는 묻지 않고 `Expected from BE`에 제안합니다.

BE에게 묻는 카드는 화면의 위치에서 시작하고 질문 줄 바로 아래에 영역 표시 그림을 둡니다.
필드 이름으로 시작하는 질의는 BE도 기획도 읽지 못합니다.

## 구성

| 위치 | 내용 |
| --- | --- |
| 질문 | 화면에서 보이는 이름으로 묻는 한 줄. 필드 이름은 현재 값 행에 둠 |
| 그림 | 질문 줄 바로 아래. 대체 글에 위치와 자료를 적음. 예: `![Figma 12-08의 쿠폰 표 사용 현황 칸](img/coupon-list/question-usage-no-limit.png)` |
| 영향 범위 행 | 그 값이 보이는 구역과 구성 요소 번호. 예: `[Coupons table](#coupons-table) 3번 사용 현황` |
| 현재 값 행 | 지금 그리는 필드와 캡처 값 |
| `선택지` | 값의 뜻이 아니라 기준이나 표시 형식 |

## 유의 사항

- 그림 파일은 `img/<화면>/question-<질의 id>.png`에 둡니다. 표시 번호 1이 그 위치입니다.
- 그림을 다시 뜨는 명령은 `Sources`의 `그림 재생성 명령`에 둡니다.
- 값이 Figma에 없고 응답에만 있으면 그 응답 캡처를 그린 앱 화면을 씁니다. 캡처 날짜는 근거 행에 적습니다.
- 구현 전이라 앱 화면이 없으면 그 값이 들어갈 Figma 칸에 표시합니다.
  Figma에도 그 칸이 없으면 값이 속한 구역에 표시합니다.
- 사용자가 뜻을 모르겠다고 한 카드는 같은 id를 두고 내용을 다시 씁니다.
- 서버 값의 뜻은 spec에 있는 값이 캡처와 어긋날 때만 BE에게 묻습니다.
- spec에 없는 endpoint와 필드는 묻지 않고 `Expected from BE`에 제안합니다.

## 관련 규칙

- 4.7: 영역 표시 그림을 만드는 법
- 2.3: 값의 뜻을 물을지

**Incorrect 1 (필드 이름과 내부 용어만 있어 화면의 어느 위치의 값인지 알 수 없습니다):**

`coupon-list.md`

```markdown
### usage-no-limit

> `quantity`가 `null`이면 무슨 뜻입니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | BE |
| 상태 | Waiting on BE |
| 근거 | `Coupon.quantity` nullable 여부 |
```

**Correct 1 (화면의 위치, 영역 표시 그림, 현재 값, 추천이 있는 선택지로 씁니다):**

`coupon-list.md`

```markdown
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
```
