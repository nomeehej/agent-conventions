# Blueprint 설계서 컨벤션 Rule Index

- Skill: `blueprint`
- Routing digest: `sha256:97532291b826d8f7c50c8c69ec92cfc9775ec59aad241c505cd4667dfabfc705`

## Direct Companions

- `figma` (`conditional`) · Applies when: Figma 파일이나 노드를 설계서의 근거 자료로 읽습니다. · [SKILL.md](../figma/SKILL.md) · [RULES_INDEX.md](../figma/RULES_INDEX.md)
- `testing` (`conditional`) · Applies when: 설계서의 상태 표나 Scenarios 표에서 테스트 케이스나 story를 뽑거나 Scenarios 표를 쓰거나 고치거나 단계별 검사 명령을 케이스 ID로 채웁니다. · [SKILL.md](../testing/SKILL.md) · [RULES_INDEX.md](../testing/RULES_INDEX.md)

## Local Rules

- B01-01 | material-build-the-truth-table-first | 새 프로젝트의 프로젝트 설계서를 쓸 때. Figma, 기획 데모, API spec이 새 판으로 왔을 때.
- B01-02 | material-compare-sources-item-by-item | 전달문, 기획 데모, Figma가 둘 이상 있는 화면 설계서를 쓸 때. 새 판의 데모나 Figma를 옛 판과 견줄 때.
- B01-03 | material-read-figma-as-ux-not-pixels | Figma 파일이나 노드를 설계서의 근거 자료로 읽을 때. Figma의 폭, 간격, 줄 높이를 설계서에 적으려 할 때. 제외: 설계서 없이 Figma를 보고 코드를 구현하는 경우.
- B01-04 | material-confirm-response-shapes-with-captures | 화면 설계서에 API 응답 필드나 값 규칙을 적을 때. spec에 없는 필드나 빈 배열 처리를 설계서에 넣으려 할 때.
- B02-01 | question-keep-cards-in-the-screen-doc | 설계 중에 결정이나 질의가 생겨 카드를 만들 때. 설계서 본문에서 결정이나 질의를 가리킬 때. 질의를 모은 목록 파일을 만들려 할 때.
- B02-02 | question-write-cards-with-options-and-one-pick | 설계서에 질의 카드를 추가하거나 고칠 때. 사용자가 질의를 읽고 답을 정하지 못하겠다고 할 때.
- B02-03 | question-filter-what-needs-another-person | 설계서에 기획이나 BE에게 묻는 질의 카드를 새로 더할 때. 질의 없이 정한 결정을 닫힌 카드로 남길 때. 구현 단계 표의 상태를 \`Blocked\`로 정할 때.
- B02-04 | question-give-be-cards-a-figure | 답변자가 BE인 질의 카드를 쓸 때. 사용자가 BE 질의의 뜻을 모르겠다고 할 때.
- B02-05 | question-close-cards-in-place-with-the-result | 답이 와서 질의 카드를 닫을 때. 질문 없이 정한 갈림길을 설계서에 남길 때. 새 근거 자료가 사용자가 앞서 답한 것과 어긋날 때.
- B03-01 | structure-keep-two-file-kinds | 설계서 파일을 새로 만들 때. 설계서 파일을 나누거나 합치려 할 때. 설계서 폴더의 위치나 커밋 여부를 정할 때.
- B03-02 | structure-order-screen-docs-for-two-readers | 화면 설계서를 쓰거나 절을 옮길 때. 화면 설계서에 새 중분류를 더할 때.
- B03-03 | structure-keep-code-owned-values-out | 화면 설계서에 구현용 정보를 넣을 때. 구현이 끝난 화면 설계서를 정리할 때.
- B03-04 | structure-keep-the-body-current-and-log-revisions | 전달문, Figma 새 판, spec 새 커밋, 질의 답변을 받아 설계서를 고칠 때. 설계서 본문에 날짜가 붙은 절이나 이름 줄을 더하려 할 때.
- B03-05 | structure-write-the-project-file-as-the-project-map | 프로젝트 설계서 \`project.md\`를 쓰거나 고칠 때. 화면 설계서에 프로젝트 전체의 라우트, 계층, 규약을 적으려 할 때.
- B03-06 | structure-define-shared-behavior-once | 두 화면 이상이 쓰는 규칙, 문구, 부품을 설계서에 적을 때. 화면 설계서의 Rules, Reuse, Copy, Errors 표에 다른 화면과 같은 행을 적으려 할 때. \`project.md\`의 Shared를 쓰거나 고칠 때.
- B03-07 | structure-state-scope-non-goals-and-done-criteria | 화면 설계서를 새로 쓸 때. 화면 설계서의 구현 범위, 제외 범위, 완료 기준을 적거나 고칠 때. | reviewWith: stage-derive-checks-from-state-tables
- B03-08 | structure-tabulate-permissions-by-role | 설계서에 역할이나 권한에 따라 달라지는 화면 동작을 적을 때. 권한이 없는 사용자에게 보일 화면을 정할 때. | reviewWith: structure-map-error-codes-to-reactions-and-copy
- B03-09 | structure-map-error-codes-to-reactions-and-copy | 화면 설계서에 API 오류 코드, 상태 코드, 응답 오류 문구를 적을 때. 요청이 실패했을 때 화면이 보일 반응을 정할 때. 제외: 구역 위치에 보이는 실패 모양만 적는 경우. | reviewWith: structure-define-shared-behavior-once, structure-define-validation-per-field, structure-tabulate-permissions-by-role
- B03-10 | structure-define-validation-per-field | 설계서에 입력 칸의 형식, 길이, 필수 여부 같은 검증 규칙을 적을 때. 폼이나 조건 입력의 오류 문구와 검사 시점을 정할 때. | reviewWith: structure-map-error-codes-to-reactions-and-copy
- B03-11 | structure-keep-glossary-and-lifecycles-in-the-project-file | 프로젝트 설계서에 도메인 용어나 엔티티의 상태 전이를 적을 때. 화면 설계서에 도메인 용어의 뜻이나 상태가 바뀌는 조건을 적으려 할 때.
- B03-12 | structure-record-constraints-in-the-project-file | 프로젝트 설계서에 데이터 규모, 지원 브라우저와 폭, 성능 목표, 보안 조건을 적을 때. 제외: 한 화면에만 해당하는 규모나 성능을 적는 경우.
- B03-13 | structure-record-responsive-behavior-by-width | 폭에 따라 구역의 열, 배치, 동작이 달라지는 요구를 화면 설계서에 적을 때. 제외: 지원하는 모든 폭에서 구역이 같은 경우.
- B04-01 | writing-divide-sections-with-headings-and-name-lines | 설계서에 문서 제목, 대분류, 중분류, 이름 줄을 쓸 때. 설계서의 빈 줄, 목록, 코드 블록, 기호를 고칠 때. 제외: 표의 칸과 행만 고치는 경우.
- B04-02 | writing-write-one-fact-per-table-row | 설계서에 표를 만들거나 표의 칸과 행을 고칠 때. 설계서의 표 한 칸에 사실을 둘 이상 적으려 할 때.
- B04-03 | writing-write-only-what-tables-cannot-show | 설계서에 설명 문단이나 목록을 쓸 때. 설계서 표의 칸에 글을 쓸 때. 설계서의 문장을 고칠 때.
- B04-04 | writing-name-sections-in-english-and-labels-in-formal-korean | 설계서의 대분류, 중분류, 이름 줄, 표 머리, 항목 이름을 정할 때. 설계서에 단계, 질의, 문서의 상태 낱말을 쓸 때.
- B04-05 | writing-link-section-names-and-keep-node-ids | 설계서에서 다른 절, 다른 파일의 절, 질의 카드를 가리킬 때. 설계서에 Figma 노드, 근거 자료, 파일 경로를 적을 때.
- B04-06 | writing-draw-flows-with-mermaid-and-trees-as-text | 설계서에 조작 흐름이나 요청 순서를 그릴 때. 설계서에 폴더나 라우트 트리, 명령을 적을 때. 제외: 화면의 모양을 보여 주는 경우.
- B04-07 | writing-show-regions-as-marked-figma-figures | 설계서에서 화면 모양이나 질의 위치를 그림으로 보여 줄 때. 화면 모양을 글자나 표로 손수 그리려 할 때. Figma 판이 바뀌어 설계서의 그림을 다시 뜰 때.
- B05-01 | stage-split-work-into-gated-stages | 화면 설계서의 \`Plan\`을 쓸 때. 구현 순서를 정하거나 바꿀 때. 제외: 설계서의 단계 표가 없는 작업 계획인 경우.
- B05-02 | stage-report-done-with-the-check-command | 설계서의 구현 단계를 끝내고 보고할 때. 구현 단계 표의 상태를 \`Done\`으로 바꿀 때. | completionGate
- B05-03 | stage-derive-checks-from-state-tables | 설계서의 상태 표나 흐름에서 테스트 케이스나 story를 뽑을 때. 화면 설계서의 \`Scenarios\` 표를 쓰거나 고칠 때. 단계별 검사 명령을 시나리오 ID로 정할 때.
- B05-04 | stage-mirror-the-plan-to-the-board-when-used | ascada 보드를 쓰는 프로젝트에서 사용자가 설계서의 구현 계획을 보드에 올리라고 할 때. 보드에서 받은 단계 상태나 질의 답변을 설계서에 옮길 때. 보드에 올린 설계서의 절을 고칠 때. 제외: 보드를 쓰지 않거나 사용자가 올리라고 하지 않은 경우.
- B06-01 | verify-run-the-checks-before-handing-over | 설계서 작업을 마무리하거나 인계할 때. 설계서를 고친 뒤 완료로 보고할 때. | completionGate
- B06-02 | verify-diff-facts-when-restyling-or-moving | 설계서의 문체를 바꾸거나 절을 옮길 때. 설계서의 절 이름이나 질의 id를 바꿀 때.