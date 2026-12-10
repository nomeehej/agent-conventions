# 설계 묶음

화면과 프로젝트의 설계를 JSON 파일에 담는 형식의 초안입니다.
읽는 사람은 설계를 맡은 사용자와 그 사용자의 코딩 에이전트뿐입니다.
기획자, 백엔드 개발자, 팀원에게는 보여 주지 않습니다.
그들에게는 사용자가 다른 경로로 묻고, 받은 답을 파일에 적어 옵니다.

JSON이 정본입니다.
참조를 검사하고, 단계 상태를 계산하고, 한 단계의 조각을 뽑으려면 구조가 필요하기 때문입니다.
사용자는 JSON을 열지 않고 스크립트가 만든 글을 읽습니다.
HTML도 사이트도 만들지 않습니다.

예시는 쿠폰 관리 프로젝트입니다.

| 파일 | 내용 |
| --- | --- |
| [project.json](./project.json) | 화면 둘 이상이 쓰는 것. 역할, 용어, 상태 전이, 제약, 공통 이동과 오류, 규약 |
| [coupon-list.json](./coupon-list.json) | 쿠폰 목록 화면 |
| [coupon-form.json](./coupon-form.json) | 쿠폰 등록 화면 |
| `*.txt` | 위 JSON에서 만든 글. 직접 고치지 않음 |
| [packet.mjs](./packet.mjs) | 검사, 글 만들기, 글 파일 만들기와 확인, JSON 배치. 패키지 의존 없음 |

## 형식

묶음은 JSON 하나이고 네 목록을 가집니다. 키 순서는 어디서나 같습니다.

| 키 | 담는 것 | 항목의 필드 |
| --- | --- | --- |
| `screen` 또는 `project` | 머리. 화면 묶음은 `screen`, 프로젝트 묶음은 `project` | 화면은 `id`, `name`, `route`, `stage`, `created`, `revised`, `summary`. 프로젝트는 `name`, `created`, `summary`, `screens`(`id`, `name`, `route`) |
| `sources` | 기준 자료. 화면 묶음에만 있음 | `items`(`id`, `name`, `ver`, `file`, `decides`), `conflicts`(항목, 자료별 값, `wins`), `recapture` |
| `know` 알 것 | 주제별 블록. 한 단계에 통째로 건넬 만큼 작게 | `id`, `title`, `figure`?, `lines`, `cols`와 `rows` |
| `ask` 물을 것 | 다른 사람이 답할 질문 | `id`, `to`, `question`, `options`, `pick`, `meanwhile`, `evidence`, `at`, `blocks`, `answer`?, `answered`? |
| `decided` 정한 것 | 묻지 않고 정한 결정 | `id`, `title`, `why`, `on` |
| `do` 할 것 | 구현 단계 | `id`, `title`, `outcome`, `check`, `after`, `knows`, `scenarios`, `done`? |

- `lines`는 한 줄에 사실 하나입니다. `rows`는 표 꼴 내용에 씁니다. `cols`에 칸 이름을 `a | b | c`로 적고 행마다 `값 | 값 | 값` 한 줄을 씁니다. 빈 칸은 `-`입니다. 한 블록에 둘 다 있으면 `lines`를 먼저 찍습니다.
- `ask.options`는 `id`(A, B), `text`, `effect`입니다. `pick`은 추천 선택지, `meanwhile`은 답이 오기 전에 쓰는 선택지이고 없으면 `null`입니다.
- `ask.at`은 목록입니다. 첫 항목은 값을 정한 줄이 있는 블록이고 표시가 거기에 달립니다. 나머지는 같은 값이 다시 나오는 모든 자리입니다. 글에는 이 자리가 고칠 곳으로 찍힙니다.
- `ask.blocks`는 질문이 막는 `do`입니다.
- `do.scenarios`는 `id | 구역 | 태그 | 문장` 꼴의 줄이고 구역은 `know` 블록을 가리키는 참조입니다. `do.after`는 먼저 끝나야 하는 `do`, `do.knows`는 그 단계가 쓰는 `know` 블록입니다.
- 키 이름은 짧은 영어, 값은 한국어입니다. 객체는 한 줄에 들어가면 한 줄로 씁니다.

### 프로젝트 묶음

`project.json`은 화면 둘 이상이 쓰는 것을 한 번만 적습니다. 화면 묶음은 그것을 다시 적지 않고 참조합니다.
프로젝트 묶음은 화면 묶음과 같은 폴더에 두고 이름은 늘 `project.json`입니다.
`project.screens`와 화면 묶음의 `screen`(`id`, `name`, `route`)은 서로 맞아야 합니다.

### 참조

다른 항목을 가리키는 표기는 하나입니다.

| 표기 | 가리키는 곳 |
| --- | --- |
| `@id` | 같은 파일의 항목 |
| `@묶음/id` | 그 묶음의 항목. 묶음 이름은 파일 이름이고 프로젝트는 `project` |

- id는 소문자 영문, 숫자, 하이픈이고 한 파일 안에서 네 목록을 통틀어 겹치지 않습니다.
- `knows`, `at`, `after`, `blocks`, 표시의 `ask`, 시나리오의 구역에는 참조만 적습니다. 가리킬 수 있는 목록이 칸마다 정해져 있습니다.
- 줄과 문장 안에서는 어디에든 씁니다. 뒤에 조사가 붙어도 됩니다.
- 블록 안의 한 행을 가리킬 때는 참조 뒤에 그 행의 코드 이름을 붙입니다. 예: ``@project/navigation `goToCouponForm` ``
- 단계의 `knows`에 프로젝트 블록을 적으면 `--step` 조각에 그 블록이 실립니다.
- 스크립트가 모든 참조를 검사하고, 풀리지 않으면 JSON 경로와 함께 종료 코드 1로 끝납니다.

### 값의 세 상태

값은 그 값을 정하는 줄 한 곳에서만 표시합니다.

| 상태 | 쓰는 법 | 단계에 미치는 영향 |
| --- | --- | --- |
| 확정 | 문자열 그대로 | 없음 |
| 가정 | `{"line": "…", "ask": "@질문"}` 또는 `{"line": "…", "waits": "BE spec"}`. 적어 둔 값을 답이 올 때까지 씁니다 | `waits`가 있으면 그 블록을 쓰는 단계는 waiting |
| 미정 | `{"line": "…", "ask": "@질문"}`이고 그 질문의 `meanwhile`이 `null`. 줄에 값을 적지 않습니다 | 그 블록을 쓰는 단계는 blocked |

- `waits`는 물을 상대가 없고 팀이 밖의 결정을 기다릴 때 씁니다.
- 표시는 `lines`의 줄에만 답니다. `rows`의 행에는 달지 않습니다.
- 구멍은 질문 하나나 기다리는 것 하나로 셉니다. 같은 질문을 가리키는 줄이 여럿이어도 한 구멍입니다.

### 단계 상태

단계 상태는 파일에 적지 않고 `packet.mjs`가 매번 계산합니다. 위에서부터 첫 조건으로 정합니다.

| 상태 | 조건 |
| --- | --- |
| done | `done`에 날짜가 있음 |
| blocked | `after`가 덜 끝났거나, 열린 질문의 `blocks`가 가리키거나, 쓰는 블록에 미정 줄이 있음 |
| waiting | 쓰는 블록에 `waits` 줄이 있음 |
| ready | 그 밖 |

## 보는 법

모든 출력은 색 없는 글이고 120칸 안입니다.

| 명령 | 출력 |
| --- | --- |
| `node packet.mjs coupon-list.json` | 화면 요약. 단계 상태, 열린 질문, 가정과 미정, 다음에 시작할 단계 |
| `node packet.mjs .` | 프로젝트 요약. 화면별 단계와 질문 수, 물을 상대별 열린 질문, 프로젝트에서 정한 것 |
| `node packet.mjs coupon-list.json --all` | 묶음 전체. 요약, 알 것 전문, 질문마다 선택지와 근거와 고칠 자리, 정한 것, 단계마다 시나리오 |
| `node packet.mjs coupon-list.json --step build-table` | 한 단계의 조각. 시나리오, 그 단계가 쓰는 블록(프로젝트 블록 포함), 닿는 열린 질문. 에이전트에게는 이 출력만 건넵니다 |
| `node packet.mjs . --format` | JSON을 정한 배치로 다시 씀 |

파일 하나를 열어도 같은 폴더의 다른 묶음을 읽습니다. 참조가 그 묶음을 가리키기 때문입니다.
설계가 틀리면 어떤 명령이든 문제를 JSON 경로와 함께 찍고 종료 코드 1로 끝납니다.

## 글 파일

`--all` 글을 JSON 옆에 `<이름>.txt`로 둡니다. 사용자는 이 파일을 읽고 JSON은 열지 않습니다.

```sh
node prototype/blueprint-packet/packet.mjs prototype/blueprint-packet --write
node prototype/blueprint-packet/packet.mjs prototype/blueprint-packet --check
```

- `--write`는 파일이나 폴더에 든 묶음마다 `.txt`를 만듭니다. 첫 줄은 `<이름>.json에서 만든 파일입니다. 직접 고치지 않습니다.`입니다. 날짜는 적지 않습니다.
- `--check`는 `.txt`가 없거나 JSON에서 만든 글과 다르면 종료 코드 1로 끝납니다.
- 고칠 때는 JSON을 고치고 `--write`로 `.txt`를 다시 만듭니다.

## 보드 없이 쓰기

파일이 끝까지 유일한 정본입니다.

- 답이 오면 그 질문의 `answer`와 `answered`(날짜)를 적습니다. 질문 항목은 지우지 않습니다.
- 그 질문을 가리키던 줄에서 표시를 지웁니다. 답이 가정과 다르면 줄의 값도 고칩니다.
- `ask.at`의 나머지 자리에도 같은 값이 있으면 함께 고칩니다.
- 단계를 마치면 `done`에 날짜를 적습니다.
- `--write`로 `.txt`를 다시 만듭니다.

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
