# 설계 자료 구조

화면 하나를 JSON 한 파일로 적고 `build.ts`가 HTML 한 장으로 만듭니다.
정확한 모양은 `model.ts`가 정하고, 이 문서는 쓰는 사람이 알아야 할 약속만 적습니다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `data/project.json` | 화면 목록, 근거 자료, 역할, 용어, 한도, 공통 명세, 화면을 가로지르는 질의 |
| `data/<화면 id>.json` | 화면 하나. 쿠폰 목록은 전부 옮겼고 쿠폰 등록은 `converted: false`로 질의 카드만 둠 |

## 화면 파일의 최상위

`id` `name` `label` `stage` `created` `revised` `asOf` `summary` `scope` `regions` `validation` `permissions` `api` `fields` `mock` `errors` `state` `rules` `reuse` `tree` `plan` `followups` `scenarios` `compare` `read` `recapture` `questions`

- 구역(`regions`)은 부품(`parts`)을 번호 1부터 빈틈없이 가집니다. 부품마다 규칙 줄, Figma 노드를 적습니다.
- 흐름은 `nodes`와 `edges`로 적고 화면에서 HTML과 CSS로 그립니다. Mermaid는 쓰지 않습니다.
- 계획 단계는 `ids` 접두사(`CPL-00`)로 시나리오를 묶습니다. 시나리오 하나는 단계 하나에만 속합니다.
- 시나리오의 `at`은 구역 id 또는 `permissions` `errors` `states` 가운데 하나입니다.

## 글 쓰는 법

1. 한 문자열에 사실 하나를 씁니다. 여러 사실은 배열 항목으로 나눕니다.
2. 문단이 필요한 값만 인라인 Markdown을 씁니다. `` `code` ``와 `**굵게**`만 허용합니다. 표나 목록을 문자열에 넣지 않습니다.
3. 참조는 문자열 안에 `[[...]]`로 씁니다. 뒤에 `|표시 글`을 붙이면 보이는 글이 바뀝니다.

| 쓰는 모양 | 가리키는 것 |
| --- | --- |
| `[[B4]]` | 질의 카드 |
| `[[CPL-012]]` | 시나리오 |
| `[[role:admin]]` | 역할 |
| `[[term:status]]` | 용어 |
| `[[limit:widths]]` | 한도 |
| `[[shared:formatDate]]` | 공통 명세 |

화면에 찍는 문구의 `{total}` 같은 자리 표시는 그대로 글자입니다. 참조와 겹치지 않습니다.

## 임시 값과 미정

값은 문자열이거나 표시를 가진 객체입니다.

```json
{"text": "총 발급 수량이 없으면 `사용 수 / 제한 없음`", "status": "assumed", "question": "B4"}
```

- `status: "assumed"`는 가정입니다. 답이 오기 전에 쓰는 값이고, 기다리는 열린 질의 `question`이나 BE `waits`를 가져야 합니다.
- `status: "open"`은 미정입니다. 값 글이 없어야 합니다.
- 질의 id가 열린 카드를 가리키지 않으면 `build.ts`가 실패합니다.
- 헤더의 가정 수와 미정 수는 자료를 훑어 세므로 손으로 적지 않습니다.

## 쓰지 않은 것과 아직 쓰지 않은 것

- `"validation": "none"`처럼 해당 없음은 값으로 적습니다.
- 키가 없으면 아직 쓰지 않은 것입니다. 화면에 "아직 쓰지 않음"으로 나옵니다.

## 질의 카드

- `state`는 `open` 또는 `resolved`입니다. 표시의 `status`와 다른 이름입니다.
- 열린 카드는 `options`, `blocks`, `fallback`을 가집니다. 추천 선택지는 정확히 하나입니다. `blocks`가 빈 배열이면 막지 않는다는 뜻입니다.
- 풀린 카드는 `how` `date` `asked` `answer`를 가집니다.
- 카드는 화면 파일의 `questions`에 두거나, 화면을 가로지르면 `project.json`에 둡니다.

## 참조 검사

`npm run proto:view`는 HTML을 쓰기 전에 모든 참조를 검사하고, 하나라도 풀리지 않으면 원인 목록을 찍고 실패합니다.

- 질의, 시나리오, 구역, 부품, 역할, 용어, 한도, 공통 명세 id
- Figma 노드 id(대체 그림 SVG에서 찾음), 자료 파일, 구역 그림 파일
- 부품 번호, 계획 단계 소유, 오류 행의 글 출처(`textOf`)

## 보기

헤더는 화면 이름, 화면 id, 라우트, 작성일과 수정일, 열린 질의와 가정과 미정 수, 근거 자료 판을 보입니다.
탭은 화면, 질의, 구현, 계획, 검사, 근거이고 "전체"는 모든 탭을 한 페이지에 잇고 "이 페이지" 목록을 둡니다.
프로젝트 보기는 두 화면의 질의 카드를 한 곳에 모아 답하는 쪽과 상태로 거릅니다.
