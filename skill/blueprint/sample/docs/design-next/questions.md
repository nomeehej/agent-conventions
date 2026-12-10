---
name: Questions
label: 질의 목록. 모든 화면의 질의 카드와 화면에 묶이지 않는 질의
created: 2026-12-02
---

질의 카드는 이 문서에만 있음.
화면 설계서에는 질의가 걸린 칸마다 표시만 있고 그 표시가 이 문서의 카드로 이어짐.

- 번호는 풀려도 유지
- Q = 기획이 답함. B = BE가 답함
- D = 개발이 정한 것. 질문 없이 정했어도 결정으로
- R = 앞선 답과 새 근거 자료가 어긋날 때 다시 묻는 재질의. 문서를 맡긴 사용자가 답함

열린 것 3개, 풀린 것 4개.

## Open

### Q3. 정률 할인의 상한은 몇 퍼센트인가요?
<a id="q3"></a>

기획이 답함. `Waiting on plan`. 답이 오기 전에는 A로 설계하고 단계를 막지 않음.

걸린 곳 = [Coupon form › Coupon fields › 할인 값](../design/screen/coupon-form.md#coupon-fields)

- 전달문 12-01은 상한 100%. [전달문 12-01 등록](../../materials/delivery-note-1201.md#등록)
- spec 12-01의 `discountValue` 설명은 상한 90. [`openapi-coupons.yaml`](../../materials/openapi-coupons.yaml)
- 입력 규칙의 기준 = spec. [Materials](README.md#materials)
- 지금 본문 = 상한 90

| 선택지 | 답 | 화면에서 달라지는 것 |
| --- | --- | --- |
| A ![FE 추천](../design/img/star.svg) 현재 | 90%. spec의 `discountValue` 설명 | 상한 값 하나 |
| B | 100%. 전달문 12-01의 값. spec 변경은 BE에 요청 | 상한 값 하나. BE 요청 한 건 |

### B4. 총 발급 수량이 없는 쿠폰의 사용 현황은 어떻게 표시하나요?
<a id="b4"></a>

BE가 답함. `Waiting on BE`. 답이 오기 전에는 A로 설계하고 단계를 막지 않음.

걸린 곳 = [Coupon list › Coupons table › 사용 현황 칸](screen/coupon-list.md#coupons-usage)

![B4 자리. 쿠폰 표 사용 현황 칸](../design/img/coupon-list/question-b4.png)

- 응답 캡처 [`capture-coupons.json`](../../materials/capture-coupons.json) 2026-12-03의 `VIP-LEGACY` 행은 `quantity`가 `null`
- spec [`openapi-coupons.yaml`](../../materials/openapi-coupons.yaml) 12-01의 `Coupon`은 `quantity`를 정수 필수로 적음

| 선택지 | 답 | 화면에서 달라지는 것 |
| --- | --- | --- |
| A ![FE 추천](../design/img/star.svg) 현재 | 총 발급 수량이 없음 = 제한 없는 쿠폰 | `사용 수 / 제한 없음`으로 표시 |
| B | 총 발급 수량이 없음 = 서버 오류. BE가 값을 채워 보냄 | 없음. spec의 정수 그대로 |

### R6. 상태 선택 기본값을 진행 중으로 바꾸나요?
<a id="r6"></a>

사용자가 답함. `User decides`. 답이 오기 전에는 A로 두고 단계를 막지 않음.

걸린 곳 = [Coupon list › Filter bar › 상태 선택](screen/coupon-list.md#filter-status)

- 사용자의 12-04 답([Q1](#q1))은 전체
- [Figma 12-08 메모](<../../materials/10-01 쿠폰 목록.svg#node-20-119>)는 진행 중. 바꿀 근거는 이 메모뿐
- 변경 요청서 = [261208 Figma](../design/change/261208-figma.md)
- 지금 본문 = 기본값 전체

| 선택지 | 답 | 화면에서 달라지는 것 |
| --- | --- | --- |
| A ![FE 추천](../design/img/star.svg) 현재 | 12-04 답대로 전체 유지 | 없음 |
| B | Figma 12-08 메모의 진행 중 | 기본값 하나 |

## Resolved

줄을 누르면 질의가 열림.

### Coupon list

<details id="q1">
<summary><b>Q1</b> 만료 쿠폰 = 기본 목록에 포함, 상태 선택으로 거름 <code>As recommended 2026-12-04</code></summary>

| 질문 | 답 |
| --- | --- |
| 만료된 쿠폰을 기본 목록에 보이나요? | 포함. 상태 선택 기본값 = 전체 |

</details>

### Coupon form

<details id="d5">
<summary><b>D5</b> 쿠폰 코드 = 입력 중 대문자로 바꿈, 소문자를 오류로 거절하지 않음 <code>Dev decision 2026-12-03</code></summary>

| 질문 | 답 |
| --- | --- |
| 소문자로 입력한 쿠폰 코드를 어떻게 하나요? | 입력 중 대문자로 바꿔 표시. 형식 오류는 그 밖의 글자에만 |

</details>

<details id="d7">
<summary><b>D7</b> 할인 방식 변경 = 입력해 둔 할인 값을 비움 <code>Dev decision 2026-12-09</code></summary>

| 질문 | 답 |
| --- | --- |
| 할인 방식을 바꿀 때 입력해 둔 할인 값을 어떻게 하나요? | 비움. 정액과 정률의 입력 범위가 달라 옛 값이 오류가 되기 때문 |

</details>

### Project

화면에 묶이지 않는 질의.

<details id="d2">
<summary><b>D2</b> 목록 조건 = 주소에 보관, 화면 상태 아님 <code>Dev decision 2026-12-02</code></summary>

| 질문 | 답 |
| --- | --- |
| 목록 조건(상태, 검색어, 페이지)을 어디에 두나요? | 주소 `status`, `keyword`, `page`. 새로고침과 뒤로 가기에서 복원 |

</details>
