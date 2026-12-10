---
name: Questions
label: 질의 목록. 화면별 열린 질의와 화면에 묶이지 않는 질의
created: 2026-12-02
---

화면 질의는 화면 설계서의 Questions 절에 있음.

| Screen | Open | Resolved | Note |
| --- | --- | --- | --- |
| [Coupon list](screen/coupon-list.md#questions) | [B4](screen/coupon-list.md#b4), [R6](screen/coupon-list.md#r6) | 1 | |
| [Coupon form](screen/coupon-form.md#questions) | [Q3](screen/coupon-form.md#q3) | 2 | D5, D7 |
| [Project](#project) | — | 1 | D2 |

- 번호는 풀려도 유지
- 접두 = B (BE가 답함), Q (기획이 답함), D (개발이 정한 것, 질문 없이 정했어도 결정으로)
- 접두 R = 앞선 답과 새 근거 자료가 어긋날 때 다시 묻는 재질의. 문서를 맡긴 사용자가 답함

## Project

화면에 묶이지 않는 질의.

<details id="d2">
<summary><b>D2</b> 목록 조건 = 주소에 보관, 화면 상태 아님 <code>Dev decision 2026-12-02</code></summary>

| Asked | Answer |
| --- | --- |
| 목록 조건(상태, 검색어, 페이지)을 어디에 두나요? | 주소 `status`, `keyword`, `page`. 새로고침과 뒤로 가기에서 복원 |

</details>
