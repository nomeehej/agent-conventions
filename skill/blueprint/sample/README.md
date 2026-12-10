관리자 콘솔의 쿠폰 관리 기능을 blueprint 규칙대로 설계한 문서 한 벌입니다.
기능, 화면, 근거 자료는 모두 가상입니다.
근거 자료를 받아 설계 문서를 쓰고 변경 요청을 반영하는 작업의 결과물입니다.

## 구조 시안

문서 구조를 바꿔 본 시안이 [docs/design-next](docs/design-next/README.md)에 있습니다.
blueprint 규칙은 이 구조를 아직 설명하지 않습니다.
설계 문서를 쓰는 에이전트는 시안이 아니라 규칙을 따릅니다.
쿠폰 목록 화면만 바꿨으므로 현재 문서와 나란히 놓고 비교할 수 있습니다.

| 비교할 문서 | 현재 | 시안 |
| --- | --- | --- |
| 입구 | [docs/design/README.md](docs/design/README.md), [overview.md](docs/design/overview.md) | [docs/design-next/README.md](docs/design-next/README.md) |
| 질의 | [docs/design/questions.md](docs/design/questions.md) | [docs/design-next/questions.md](docs/design-next/questions.md) |
| 화면 설계서 | [docs/design/screen/coupon-list.md](docs/design/screen/coupon-list.md) | [docs/design-next/screen/coupon-list.md](docs/design-next/screen/coupon-list.md) |
| 구조화 자료에서 만든 보기 | 위 화면 설계서와 같은 내용 | [HTML 시안](https://agent-conventions.nomeehej.dev/prototype/blueprint-view/), 정본은 저장소의 `prototype/blueprint-view/data/coupon-list.json` |

바뀐 점은 다섯 가지입니다.

1. 질의 카드는 `questions.md` 한 곳에만 두고, 화면 설계서에는 걸린 칸마다 표시만 둡니다.
2. overview를 폴더 `README.md`로 합쳐 화면 표와 답을 기다리는 질의 표를 맨 앞에 둡니다.
3. 화면 설계서는 `# Screen`부터 시작하고, 구역마다 그림, 부품, 동작, 상태, 글을 한곳에 모읍니다.
4. 비어 있는 값은 `값 (가정, B4)`와 `미정 (Q번호)` 두 표시로만 적고, 그 값을 정한 칸 한 곳에만 답니다.
5. 표 머리와 줄 앞 이름은 한국어로 씁니다.

## 견본의 범위

화면은 둘입니다. 쿠폰 목록과 쿠폰 등록입니다.
역할은 `admin`, `operator`, `viewer` 셋입니다.
쿠폰 상태는 초안, 진행 중, 일시 중지, 만료 넷입니다.
설계 문서는 구현 전 단계에 있습니다. 코드는 없습니다.

## 대체 근거 자료

실제 프로젝트의 근거 자료를 그대로 실을 수 없어서 대체품을 만들었습니다.

- Figma 프레임은 SVG 와이어프레임입니다. 프레임 이름은 Figma와 같게 붙였습니다.
- 설계 문서의 Figma 링크는 figma.com이 아니라 대체 그림의 노드 위치(`#node-20-112`)로 이어집니다. 실제 프로젝트에서는 `figma.com/design/…?node-id=…` 링크를 겁니다.
- 영역 표시 그림은 대체 그림을 잘라 번호를 붙인 PNG입니다. 실제 프로젝트에서는 `figma-capture.mjs`가 Figma 프레임에서 만듭니다.
- API 응답 캡처는 지어낸 JSON입니다.
- spec은 쿠폰 endpoint만 발췌했습니다.

## 읽는 순서

1. [근거 자료](materials/README.md). 에이전트가 받은 입력
2. [Overview](docs/design/overview.md). 프로젝트 지도와 기준 자료표
3. [Coupon list](docs/design/screen/coupon-list.md). 화면 설계서 하나
4. [Coupon form](docs/design/screen/coupon-form.md). 두 번째 화면 설계서
5. [Questions](docs/design/questions.md). 화면별 질의 목록
6. [261208 Figma](docs/design/change/261208-figma.md). 반영이 끝난 변경 요청서

설계 문서 전체의 색인은 [docs/design](docs/design/README.md)에 있습니다.

## 표기 범례

| 표기 | 뜻 |
| --- | --- |
| Q, B | 질의. Q는 기획이, B는 BE가 답합니다 |
| D | 개발 결정. 질문 없이 정했어도 갈림길이면 결정으로 남깁니다 |
| R | 앞선 사용자 답과 새 근거 자료가 어긋날 때 다시 묻는 재질의입니다. 문서를 맡긴 사용자가 답합니다 |
| FE, BE | 화면을 만드는 쪽과 서버를 만드는 쪽입니다 |
| Blocks | 그 질의가 막는 구현 단계입니다. `없음`이면 막지 않습니다 |
| Fallback | 답이 오기 전에 쓰는 값입니다. 있으면 단계를 막지 않습니다 |
| Ready | 지금 시작할 수 있는 단계입니다 |
| Blocked | 앞 단계나 답을 기다리는 단계입니다 |
| Waiting on BE | BE가 줘야 끝나는 연동 단계입니다 |

## 근거 자료가 서로 어긋나는 곳

| 항목 | 어긋남 | 설계 문서의 처리 |
| --- | --- | --- |
| 열 순서, 열 머리 글 | 전달문 12-01은 상태가 다섯 번째 열이고 `쿠폰 이름`입니다. Figma 12-08은 첫 열이고 `쿠폰명`입니다 | Figma 기준 (배치, 문구). [Sources 대조 표](docs/design/screen/coupon-list.md#sources) |
| 정률 할인 상한 | 전달문은 100%, spec은 90입니다 | 입력 규칙의 기준은 spec이므로 90입니다. 기획에는 [Q3](docs/design/screen/coupon-form.md#q3)으로 묻습니다 |
| 상태 선택 기본값 | 사용자의 12-04 답은 전체, Figma 12-08 메모는 진행 중입니다 | 사용자 답이 먼저입니다. [Q1](docs/design/screen/coupon-list.md#q1)을 지키고 [R6](docs/design/screen/coupon-list.md#r6)으로 다시 묻습니다 |
| 총 발급 수량 | 캡처에는 `null`, spec은 정수 필수입니다 | [B4](docs/design/screen/coupon-list.md#b4)로 BE에 묻고 답이 오기 전에는 제한 없음으로 표시합니다 |
| 상태 변경 endpoint | 전달문과 Figma에는 있고 spec에는 없습니다 | FE가 모양을 제안하고 mock으로 구현합니다. [Expected from BE](docs/design/screen/coupon-list.md#expected-from-be) |

## 여기서 볼 곳

- 기준 자료표가 충돌을 정하는 곳: [Overview의 Materials](docs/design/overview.md#materials)와 [Coupon list의 Sources](docs/design/screen/coupon-list.md#sources)입니다.
- 열려 있어도 단계를 막지 않는 질의: [Q3](docs/design/screen/coupon-form.md#q3)입니다. Fallback이 있고 `Blocks`가 `없음`입니다.
- 응답 캡처에서 나온 B 질의: [B4](docs/design/screen/coupon-list.md#b4)입니다. 영역 표시 그림과 캡처 날짜가 붙습니다.
- 반영이 끝난 변경 요청서: [261208 Figma](docs/design/change/261208-figma.md)입니다. 화면 설계서 본문에는 날짜 꼬리표가 없습니다.
- 구현 전에 적은 완료 기준: [Coupon list의 Plan](docs/design/screen/coupon-list.md#plan)과 [Scenarios](docs/design/screen/coupon-list.md#scenarios)입니다.
