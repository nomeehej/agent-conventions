두 화면 이상이 같이 쓰는 동작을 한 번만 정하는 곳.

| Group | Used by | What |
| --- | --- | --- |
| [Lists](#lists) | 주문 목록, 고객 목록 | 정렬, 페이지, 행 누름, 빈 값 |
| [Navigation](#navigation) | 목록 2개, 상세 2개 | 상세로 가고 돌아오는 약속 |
| [Errors](#errors) | 모든 화면 | 로그인 만료, 네트워크 끊김의 반응과 글 |

## Lists

| What | Rule | Code |
| --- | --- | --- |
| <a id="toNextSortParams"></a>정렬 | 서버 정렬. 없음 → 오름 → 내림 → 없음. 다른 열을 누르면 그 열 오름 | `toNextSortParams` |
| <a id="isInsideInteractiveElement"></a>행 누름 | 행 어디를 눌러도 상세로. 행 안의 버튼, 링크를 누른 것은 이동 아님 | `isInsideInteractiveElement` |
| <a id="copy_empty_value_text"></a>빈 값 | 값 없는 칸 `-` | `copy_empty_value_text` |

## Errors

| What | Rule | Code |
| --- | --- | --- |
| <a id="handleUnauthorized"></a>로그인 만료 | 로그인 화면으로 이동. 이동 전 주소를 돌아올 곳으로 보관. 글 = 로그인이 만료되었습니다. | `handleUnauthorized` |
| <a id="copy_network_error_text"></a>네트워크 끊김 | 구역 자리에서 다시 시도. 글 = 네트워크 연결을 확인해 주세요. | `copy_network_error_text` |
