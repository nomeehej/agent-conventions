---
layer: full
readWhen: 보고할 때
---

# 읽은 노드, 대응표, 남은 질문과 차이 보고

보고에는 읽은 노드, 대응표, `get_design_context`, 출처, 채운 상태, 질문, 차이를 남기고 빈 항목은 "없음"입니다.

한 줄 보고로는 무엇을 읽고 무엇을 가정했는지 다음 사람이 알 수 없습니다.
구현 작업의 보고는 아래 항목을 이 순서로 담습니다.

| 항목 | 내용 |
| --- | --- |
| 읽은 노드 | 도구마다 부른 노드 id. 예산을 넘긴 호출은 어림 LLM 토큰 수도 |
| 컴포넌트 대응표 | Figma 요소와 대응물. 새로 만든 마크업과 그 이유 |
| 토큰 대응표 | Figma 변수와 프로젝트 토큰. 값이 다른 토큰 |
| `get_design_context` | 부른 노드와 이유. 자손이 40개를 넘는 노드를 부른 호출은 어림 토큰도 |
| 출처 | 서버 데이터로 둔 값, 고정 문구로 둔 글자. 레이어 이름이나 메모와 다른 글자와 그 두 값 |
| 채운 상태 | 디자인에 없어 프로젝트 기본 컴포넌트로 채운 상태. Figma에 없어 기본값으로 정한 긴 값 처리 |
| 질문 | 어긋난 메모와 화면, 조건이 밝혀지지 않은 숨긴 레이어, 가정한 문구, 목적지가 정해지지 않은 링크, 맞는 응답 필드가 없는 글자, 답 없이 선택한 쪽과 근거 |
| 차이 | 12.1 판정 중 `PASS`가 아닌 행. `UNMEASURED`도 여기에 둡니다 |

라이브러리 파일을 고친 작업의 보고는 아래 항목을 이 순서로 담습니다.
구현과 라이브러리 구성을 함께 한 작업은 두 표를 모두 씁니다.

| 항목 | 내용 |
| --- | --- |
| 바뀐 master | master 이름과 node id, variant 수의 전과 후 |
| 제안 상태 | `코드에 없는 제안.`을 단 variant |
| 새 토큰 | 만든 변수와 스타일. `NEW` 줄 그대로 |
| 갱신한 링크 | 다시 만든 Storybook design 링크 수와 이유 |
| Changelog | `다음` 칸에 더한 줄 |
| 남은 노트 | 남긴 노란 노트와 이유 |
| 검사 | 라이브러리 검사 위반 수와 대조한 섹션 |

비어 있는 항목도 지우지 않고 "없음"으로 둡니다.
없다는 사실도 확인한 결과입니다.

코드도 Figma도 바꾸지 않은 작업은 아래 항목만 적습니다.

| 작업 | 항목 |
| --- | --- |
| 디자인을 읽기만 함 | 읽은 노드, `get_design_context`, 질문, 차이. 차이에는 `측정 대상 없음`을 적습니다 |
| 라이브러리 검사만 돌림 | 검사. 검사한 페이지와 위반 수를 적고 위반마다 페이지, node id, 어긋난 규칙을 한 줄로 적습니다 |

**Incorrect 1 (무엇을 읽고 가정했는지 남기지 않습니다):**

```text
Figma대로 상품 목록 화면을 구현했습니다.
```

**Correct 1 (읽은 것, 정한 것, 남은 것을 항목별로 남깁니다):**

```text
읽은 노드           get_metadata 12:340, get_screenshot 12:341, get_variable_defs 12:341
컴포넌트 대응표     표 ui Table, 탭 ui Tabs, 상태 ui Badge, 재고 경고 칩은 새 마크업(대응물 없음)
토큰 대응표         Figma 변수 5개 대응, Content/Border/Normal은 토큰 값 #d9d9d9
get_design_context  12:377 재고 경고 칩, 대응물 없음
출처                행과 개수는 서버 응답, 컬럼 이름과 단위는 고정 문구
채운 상태           로딩 Spinner, 빈 목록 문구 가정
질문                정렬 기준. 메모 12:395 등록일 최신순, 화면 12:341 판매가순. 빈 목록 문구 가정. 12:371 안내 배너 노출 조건
차이                2회차 기준 DRIFT 1, HARDCODED 0, VARIANT 1, MISSING 0, UNMEASURED 0
```

**Correct (라이브러리를 고친 작업은 바뀐 master, 새 토큰, Changelog 줄을 남깁니다):**

```text
바뀐 master    select 40:2, variant 0 → 24. .select/option 40:30, variant 0 → 3
제안 상태      Size Large, State Hover, Focus, Disabled
새 토큰        NEW color/border/hover = cool-gray/20 [STROKE_COLOR] — 제안 Hover 테두리
갱신한 링크    없음. 새 master라 이어 둔 story 없음
Changelog      다음  select  Added  코드의 select를 master로 그림
남은 노트      없음
검사           위반 0, select 섹션과 Storybook component/ui/select story 5개 대조
```

**Correct (라이브러리 검사만 돌린 작업은 위반마다 위치와 어긋난 규칙을 적습니다):**

```text
검사           ❖ select, ❖ date-picker, 위반 3. 고치지 않음
  ❖ select       40:31  레이어 이름 Frame 12        layer-name-layers-by-role
  ❖ select       40:2   State 순서 Disabled, Hover  property-share-axis-names-values-and-order
  ❖ date-picker  52:7   노란 노트에 날짜 없음       note-sign-dated-notes-and-remove-them-when-settled
```
