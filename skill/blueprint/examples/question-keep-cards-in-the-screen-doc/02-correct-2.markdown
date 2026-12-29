**목차**

- [Questions](#questions): 프로젝트 전체에 걸친 질의와 결정
  - [list-state-in-url](#list-state-in-url): 개발 결정. 목록 조건의 보관 위치

## Questions

### list-state-in-url

> 목록 조건(상태, 검색어, 페이지)은 어디에 보관합니까?

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 답변자 | 개발 |
| 상태 | Dev decision 2026-12-02 |
| 답변 | 주소에 보관. 화면 상태에는 미보관 |
|  | 주소 키 = `status`, `keyword`, `page` |
| 결정 사유 | 새로고침과 뒤로 가기에서 조건 복원. 화면 상태 보관 대안 기각 |
| 영향 범위 | [coupon-list.md State](coupon-list.md#state) |
|  | [Navigation](#navigation) `backToCouponList` |
