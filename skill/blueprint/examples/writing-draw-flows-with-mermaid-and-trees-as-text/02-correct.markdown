**작업 버튼 처리 흐름**

```mermaid
flowchart LR
	button["작업 버튼"] --> request["상태 변경 요청"]
	request -- 성공 --> chip["행 칩 갱신"]
	request -- 409 --> refetch["목록 다시 조회"] --> expired["행 만료 표시"]
```
