# 설계 묶음

화면 하나의 설계를 JSON 파일 하나에 담는 형식의 초안입니다.
읽는 사람은 설계를 맡은 사용자와 그 사용자의 코딩 에이전트뿐입니다.
기획자, 백엔드 개발자, 팀원에게는 보여 주지 않습니다.
그들에게는 사용자가 다른 경로로 묻고, 받은 답을 파일에 적어 옵니다.

설계를 위에서 아래로 읽는 문서로 보지 않습니다.
알 것, 물을 것, 정한 것, 할 것, 이렇게 네 목록으로 봅니다.
HTML도 사이트도 만들지 않습니다. JSON 원문을 그대로 읽습니다.

예시는 쿠폰 목록 화면입니다. [coupon-list.json](./coupon-list.json)과 요약 스크립트 [brief.mjs](./brief.mjs)를 함께 둡니다.

## 형식

최상위 키는 아래 순서로 씁니다.

| 키 | 담는 것 | 항목의 필드 |
| --- | --- | --- |
| `screen` | 화면 머리 | `id`, `name`, `route`, `stage`, `created`, `revised`, `summary` |
| `sources` | 기준 자료 | `items`(`id`, `name`, `ver`, `file`, `decides`), `rules`, `conflicts`(항목, 자료별 값, `wins`. 해당 없는 자료는 키를 생략), `recapture` |
| `know` 알 것 | 주제별 블록. 한 단계에 통째로 건넬 만큼 작게 | `id`, `title`, `figure`?, `lines` 또는 `cols`와 `rows` |
| `ask` 물을 것 | 다른 사람이 답할 질문 | `id`, `to`, `question`, `options`, `pick`, `meanwhile`, `evidence`, `at`, `blocks`, `answer`?, `answered`? |
| `decided` 정한 것 | 묻지 않고 정한 결정 | `id`, `title`, `why`, `on` |
| `do` 할 것 | 구현 단계 | `id`, `title`, `outcome`, `check`, `after`, `knows`, `scenarios`, `done`? |

- `lines`는 한 줄에 사실 하나입니다. `rows`는 표 꼴 내용에만 씁니다. `cols`에 칸 이름을 `a | b | c`로 적고, 행마다 같은 순서로 `값 | 값 | 값` 한 줄을 씁니다. 빈 칸은 `-`입니다.
- `ask.options`는 `id`(A, B), `text`, `effect`입니다. `pick`은 추천 선택지, `meanwhile`은 답이 오기 전에 쓰는 선택지이고 없으면 `null`입니다.
- `ask.at`은 질문이 닿는 `know` 블록, `ask.blocks`는 질문이 막는 `do` id입니다.
- `do.scenarios`는 `id | 구역 | 태그 | 문장` 꼴의 줄입니다. `do.after`는 먼저 끝나야 하는 `do` id, `do.knows`는 그 단계가 쓰는 `know` 블록입니다.
- 키 순서는 어디서나 같고 키 이름은 짧은 영어, 값은 한국어입니다. 객체는 한 줄에 들어가면 한 줄로 씁니다.

### 값의 세 상태

값은 그 값을 정하는 줄 한 곳에서만 표시합니다.

| 상태 | 쓰는 법 | 단계에 미치는 영향 |
| --- | --- | --- |
| 확정 | 문자열 그대로 | 없음 |
| 가정 | `{"line": "…", "ask": "질문 id"}` 또는 `{"line": "…", "waits": "BE spec"}`. 적어 둔 값을 답이 올 때까지 씁니다 | `waits`가 있으면 그 블록을 쓰는 단계는 waiting |
| 미정 | `{"line": "…", "ask": "질문 id"}`이고 그 질문의 `meanwhile`이 `null`. 줄에 값을 적지 않습니다 | 그 블록을 쓰는 단계는 blocked |

`waits`는 물을 상대가 없고 팀이 밖의 결정을 기다릴 때 씁니다.
`rows`의 행에는 표시를 달지 않습니다. 임시 값은 그 값을 정한 `lines`의 한 줄에만 답니다.

### 단계 상태

단계 상태는 파일에 적지 않고 `brief.mjs`가 매번 계산합니다. 위에서부터 첫 조건으로 정합니다.

| 상태 | 조건 |
| --- | --- |
| done | `done`에 날짜가 있음 |
| blocked | `after`가 덜 끝났거나, 열린 질문의 `blocks`가 가리키거나, 쓰는 블록에 미정 줄이 있음 |
| waiting | 쓰는 블록에 `waits` 줄이 있음 |
| ready | 그 밖 |

## 보드 없이 쓰기

파일이 끝까지 유일한 정본입니다.

- 답이 오면 그 질문의 `answer`와 `answered`(날짜)를 적습니다. 질문 항목은 지우지 않습니다.
- 그 질문을 가리키던 줄에서 표시를 지웁니다. 답이 가정과 다르면 줄의 값도 고칩니다.
- 단계를 마치면 `done`에 날짜를 적습니다.
- `node prototype/blueprint-packet/brief.mjs <파일>`이 파일을 검사하고 요약을 찍습니다. 참조가 풀리지 않거나 id가 겹치거나 답한 질문에 표시가 남아 있으면 JSON 경로와 함께 문제를 찍고 종료 코드 1로 끝납니다.
- `--step <do id>`를 붙이면 그 단계의 시나리오, 그 단계가 쓰는 `know` 블록, 닿는 열린 질문만 찍습니다. 에이전트에게는 이 출력만 건넵니다.

## 보드와 함께 쓰기

작업 보드를 쓰는 사용자는 승인 뒤 항목을 보드에 만듭니다. ascada가 그런 보드 가운데 하나입니다. 다른 보드도 같은 대응으로 씁니다.

| 묶음 | 보드 | 옮기는 법 |
| --- | --- | --- |
| `know` 블록 | 지식 노트 | 블록 하나가 노트 하나. 제목은 `title`, 본문은 `lines`나 `rows` |
| `ask` | 질문 | 상대 `to`, 선택지와 추천 `pick`, 그동안 쓰는 `meanwhile`. 닿는 노트는 `at` |
| `decided` | 결정 | 제목 `title`, 이유 `why`, 날짜 `on` |
| `do` | 작업 항목 | 제목 `title`, 결과 `outcome`, 확인 명령 `check`, 선행 `after`, 읽을 노트 `knows`, 시나리오 `scenarios`. 질문의 `blocks`는 항목 사이의 대기 관계 |

올린 뒤에는 보드가 정본입니다. 파일은 더 고치지 않고 처음 초안으로만 남깁니다.

## 비공개로 두기

이 파일은 공유 저장소에 올리지 않습니다.
저장소 밖 폴더에 두거나, 저장소 안이면 `.git/info/exclude`에 경로를 적습니다.
`.git/info/exclude`는 `.gitignore`와 같은 형식이지만 내 저장소 안에만 있고 공유되지 않습니다.

```sh
echo "docs/design-packet/" >> .git/info/exclude
```
