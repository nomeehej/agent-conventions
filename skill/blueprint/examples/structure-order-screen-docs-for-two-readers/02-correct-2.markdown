### Filter bar

조건은 입력하는 동안에는 반영되지 않고, 조회 버튼을 누를 때 주소와 목록에 반영됩니다.

![Figma 12-08의 조건 줄](img/coupon-list/figma-filter.png)

**조건 줄 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 상태 선택 | 전체, 초안, 진행 중, 일시 중지, 만료 | 20:112 |
|  |  | 기본값 = 전체. Fallback [status-default](#status-default) | 20:119 메모 |
| 2 | 검색어 | 쿠폰 코드나 이름의 일부 | 20:114 |
|  |  | 빈 칸 = 조건 없음 |  |
| 3 | 조회 | 주소에 반영 → 목록 조회, 1페이지 | 20:116 |
|  | 초기화 | 기본 조건으로 복원 |  |
| 4 | 쿠폰 등록 | 누르면 등록 화면으로 이동 | 20:118 |
|  |  | [project.md Navigation](project.md#navigation) `goToCouponForm` |  |

**조건 반영 흐름**

```mermaid
flowchart LR
	input["입력 중"] -- 조회 --> query["주소 조건"] --> fetch["표 조회"]
	input -- 초기화 --> reset["기본 조건"] --> fetch
```
