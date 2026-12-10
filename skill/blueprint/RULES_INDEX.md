# Blueprint 설계 문서 컨벤션 Rule Index

- Skill: `blueprint`
- Routing digest: `sha256:c2c13e57592e5cc07b18bea28a5100aa2524114ba2668ccdd9cb473323cffe6c`

## Direct Companions

- `figma` (`conditional`) · Applies when: Figma 파일이나 노드를 설계 문서의 근거 자료로 읽는다. · [SKILL.md](../figma/SKILL.md) · [RULES_INDEX.md](../figma/RULES_INDEX.md)
- `testing` (`conditional`) · Applies when: 설계 문서의 상태 표나 Scenarios 표에서 테스트 케이스나 story를 뽑거나 Scenarios 표를 쓰거나 고치거나 Plan 표의 Check를 케이스 ID로 채운다. · [SKILL.md](../testing/SKILL.md) · [RULES_INDEX.md](../testing/RULES_INDEX.md)

## Local Rules

- B01-01 | material-build-the-truth-table-first | 새 프로젝트의 개요 문서를 쓸 때. Figma, 기획 데모, API spec이 새 판으로 왔을 때.
- B01-02 | material-compare-sources-item-by-item | 전달문, 기획 데모, Figma가 둘 이상 있는 화면 설계서나 변경 요청서를 쓸 때. 새 판의 데모나 Figma를 옛 판과 견줄 때.
- B01-03 | material-read-figma-as-ux-not-pixels | Figma 파일이나 노드를 설계 문서의 근거 자료로 읽을 때. Figma의 폭, 간격, 줄 높이를 문서에 적으려 할 때. 제외: 설계 문서 없이 Figma를 보고 코드를 구현하는 경우.
- B01-04 | material-confirm-response-shapes-with-captures | 화면 설계서에 API 응답 필드나 값 규칙을 적을 때. spec에 없는 필드나 빈 배열 처리를 문서에 넣으려 할 때.
- B02-01 | question-keep-cards-in-the-screen-doc | 설계 중에 결정이나 질의가 생겨 번호를 붙일 때. 화면 설계서 본문에서 결정이나 질의를 가리킬 때. \`questions.md\` 목록을 쓰거나 고칠 때.
- B02-02 | question-write-cards-with-options-and-one-pick | 화면 설계서나 \`questions.md\`에 질의를 추가하거나 고칠 때. 사용자가 질의를 읽고 답을 정하지 못하겠다고 할 때.
- B02-03 | question-filter-what-needs-another-person | 화면 설계서나 \`questions.md\`에 Q, B 질의나 D 결정을 새로 더할 때. Plan 표의 \`Depends on\` 칸을 채우거나 고칠 때.
- B02-04 | question-give-be-cards-a-figure | B 질의를 쓸 때. 사용자가 B 질의의 뜻을 모르겠다고 할 때.
- B02-05 | question-close-cards-in-place-with-the-result | 답이 와서 질의를 종결할 때. 질문 없이 정한 갈림길을 화면 설계서에 남길 때. 새 근거 자료가 사용자가 앞서 답한 것과 어긋날 때.
- B03-01 | structure-keep-five-document-kinds | 설계 문서를 새로 만들 때. 설계 문서를 나누거나 합치려 할 때.
- B03-02 | structure-order-screen-docs-for-two-readers | 화면 설계서를 쓰거나 절을 옮길 때. 화면 설계서에 새 절을 더할 때.
- B03-03 | structure-keep-code-owned-values-out | 화면 설계서에 구현용 정보를 넣을 때. 화면 설계서에 \`\<details\>\` 접기를 더하려 할 때. 구현이 끝난 화면 설계서를 정리할 때.
- B03-04 | structure-keep-the-body-current-and-log-changes-apart | 전달문, Figma 수정, spec 갱신을 받아 설계 문서를 고칠 때. 화면 설계서에 날짜가 붙은 절이나 소제목을 더하려 할 때.
- B03-05 | structure-write-overview-as-the-project-map | 개요 문서를 쓸 때. 화면 설계서에 프로젝트 전체의 라우트, 계층, 규약을 적으려 할 때.
- B03-06 | structure-define-shared-behavior-once | 두 화면 이상이 쓰는 규칙, 글, 부품을 설계 문서에 적을 때. 화면 설계서의 Rules, Reuse, Copy, Errors 표에 다른 화면과 같은 줄을 적으려 할 때. \`shared.md\`를 쓰거나 고칠 때.
- B03-07 | structure-state-scope-non-goals-and-done-criteria | 화면 설계서를 새로 쓸 때. 화면 설계서의 이번 범위, 만들지 않을 일, 완료 기준을 적거나 고칠 때. | reviewWith: stage-derive-checks-from-state-tables
- B03-08 | structure-tabulate-permissions-by-role | 설계 문서에 역할이나 권한에 따라 달라지는 화면 동작을 적을 때. 권한이 없는 사용자에게 보일 화면을 정할 때. | reviewWith: structure-map-error-codes-to-reactions-and-copy
- B03-09 | structure-map-error-codes-to-reactions-and-copy | 화면 설계서에 API 오류 코드, 상태 코드, 응답 오류 문구를 적을 때. 요청이 실패했을 때 화면이 보일 반응을 정할 때. 제외: 구역 위치에 보이는 실패 모양만 적는 경우. | reviewWith: structure-define-shared-behavior-once, structure-define-validation-per-field, structure-tabulate-permissions-by-role
- B03-10 | structure-define-validation-per-field | 설계 문서에 입력 칸의 형식, 길이, 필수 여부 같은 검증 규칙을 적을 때. 폼이나 조건 입력의 오류 문구와 검사 시점을 정할 때. | reviewWith: structure-map-error-codes-to-reactions-and-copy
- B03-11 | structure-keep-glossary-and-lifecycles-in-overview | 개요 문서에 도메인 용어나 엔티티의 상태 전이를 적을 때. 화면 설계서에 도메인 용어의 뜻이나 상태가 바뀌는 조건을 적으려 할 때.
- B03-12 | structure-record-constraints-in-overview | 개요 문서에 데이터 규모, 지원 브라우저와 폭, 성능 목표, 보안 조건을 적을 때. 제외: 한 화면에만 해당하는 규모나 성능을 적는 경우.
- B03-13 | structure-record-responsive-behavior-by-width | 폭에 따라 구역의 열, 배치, 동작이 달라지는 요구를 화면 설계서에 적을 때. 제외: 지원하는 모든 폭에서 구역이 같은 경우.
- B04-01 | writing-use-noun-phrases-one-fact-per-line | 설계 문서의 본문, 표, 캡션을 쓸 때. 설계 문서의 긴 문장을 고칠 때.
- B04-02 | writing-label-in-english-and-explain-in-korean | 설계 문서의 표 머리, 상태, 질의 항목 이름을 정할 때. 새 상태 말이나 질의 항목 이름을 만들려 할 때.
- B04-03 | writing-cite-at-the-end-and-link-figma-nodes | 설계 문서에 출처, Figma 노드, 파일 위치를 적을 때. 본문에 노드 id나 파일 경로가 글자로 드러날 때.
- B04-04 | writing-draw-flows-with-mermaid-and-trees-as-text | 설계 문서에서 흐름, 구조, 순서를 그림으로 그릴 때. 설계 문서에 폴더나 라우트 트리를 그릴 때. 설계 문서에 ASCII 상자로 흐름이나 구조를 그리려 할 때. 제외: 화면 모양을 보여 주는 경우.
- B04-05 | writing-show-regions-as-marked-figma-figures | 설계 문서에서 화면 모양이나 질의 위치를 그림으로 보여 줄 때. 화면 목업을 HTML이나 표로 손수 그리려 할 때. Figma 판이 바뀌어 문서의 그림을 다시 뜰 때.
- B05-01 | stage-split-work-into-gated-stages | 화면 설계서의 Plan 절을 쓸 때. 구현 순서를 정하거나 바꿀 때. 제외: 설계 문서의 단계 표가 없는 작업 계획인 경우.
- B05-02 | stage-report-done-with-the-check-command | 설계 문서의 단계 구현을 끝내고 보고할 때. Plan 표의 상태를 Done으로 바꿀 때. | completionGate
- B05-03 | stage-derive-checks-from-state-tables | 설계 문서의 상태 표나 흐름도에서 테스트 케이스나 story를 뽑을 때. 화면 설계서의 Scenarios 표를 쓰거나 고칠 때. Plan 표의 \`Check\` 칸을 케이스 ID로 채울 때.
- B06-01 | verify-run-the-checks-before-handing-over | 설계 문서 작업을 마무리하거나 인계할 때. 설계 문서를 고친 뒤 완료로 보고할 때. | completionGate
- B06-02 | verify-diff-facts-when-restyling-or-moving | 설계 문서의 문체를 바꾸거나 절을 옮길 때. 설계 문서의 절 번호나 제목을 바꿀 때.