# Server 컨벤션 Rule Index

- Skill: `server`
- Routing digest: `sha256:6027860fd016833a92b8bb2fd7740083ffebc3524f5334b5d2879a0cc7ca81fe`

## Direct Companions

- `typescript` (`required`) · [SKILL.md](../typescript/SKILL.md) · [RULES_INDEX.md](../typescript/RULES_INDEX.md)

## Local Rules

- S01-01 | module-group-files-by-concept-first | 서버 코드의 \`src\` 바로 아래나 \`src/module\` 아래에 폴더를 새로 만들거나 옮길 때. 서버에 새 개념을 더하거나 기능 하나를 통째로 지울 때. 제외: 화면만 있는 앱의 폴더를 바꾸는 경우. | reviewWith: module-place-files-by-what-they-depend-on
- S01-02 | module-keep-role-folders-inside-a-module | 서버 모듈 안에 파일이나 폴더를 새로 만들거나 이름을 바꿀 때. \`\_service\`, \`\_query\`, \`\_function\`, \`\_constant\`, \`\_type\`, \`\_sql\` 폴더를 만들 때. | reviewWith: module-group-files-by-concept-first
- S01-03 | module-place-files-by-what-they-depend-on | 서버에 함수, 상수, 타입, 스키마 파일을 새로 만들 때. 서버 파일을 다른 모듈이나 다른 역할 폴더로 옮길 때. | reviewWith: layer-divide-by-what-code-depends-on
- S01-04 | module-name-services-by-business-and-queries-by-rows | 서버의 \`\_service\`나 \`\_query\`에 함수를 만들거나 이름을 바꿀 때. | reviewWith: database-keep-queries-free-of-judgment, service-finish-one-action-in-one-service
- S02-01 | layer-divide-by-what-code-depends-on | 서버에서 요청을 받아 읽거나 쓰는 흐름을 새로 만들거나 고칠 때. 핸들러, service, query 하나가 HTTP, 순서, SQL, 판단 가운데 둘 이상을 맡을 때. | reviewWith: layer-import-downward-only, layer-keep-judgments-in-pure-functions
- S02-02 | layer-import-downward-only | 서버 파일에 가져오기를 더하거나 바꿀 때. 서버의 두 층이 같은 타입을 함께 쓰게 될 때. | reviewWith: layer-divide-by-what-code-depends-on, tooling-block-layer-violations-with-lint
- S02-03 | layer-keep-judgments-in-pure-functions | service나 query 안에서 저장된 값과 입력을 비교해 되는지 안 되는지 정할 때. 저장할 값을 여러 필드나 시각으로 계산할 때. | reviewWith: service-return-refusals-and-throw-failures
- S02-04 | layer-create-long-lived-objects-at-the-entry | DB 연결, 캐시, 구독 목록, 바깥 서비스의 클라이언트를 만들거나 옮길 때. 서버 파일의 최상위에 값이 바뀌는 변수나 연결을 둘 때. | reviewWith: entry-assemble-in-app-and-start-in-main, service-take-the-database-first-and-now-in-params
- S03-01 | route-keep-handlers-to-http | \`\*.route.ts\`의 핸들러를 만들거나 고칠 때. route 파일을 앱에 연결하는 방식을 바꿀 때. 사람과 스크립트, 역할처럼 요청한 쪽에 따라 요청의 규칙이 달라질 때. | reviewWith: route-answer-errors-in-one-shape, route-keep-each-contract-beside-its-handler, service-finish-one-action-in-one-service
- S03-02 | route-validate-requests-with-schemas | 요청의 본문, 주소, 쿼리, 헤더에서 값을 읽을 때. 입력의 길이, 범위, 형식, 필드 사이의 관계를 검사할 때. | reviewWith: layer-keep-judgments-in-pure-functions, route-describe-every-field-with-an-example
- S03-03 | route-declare-response-fields-one-by-one | DB에서 읽은 행을 응답으로 내보낼 때. 응답에 필드를 더하거나 뺄 때. 응답에 들어가는 표에 열을 더할 때. | reviewWith: route-describe-every-field-with-an-example, route-keep-handlers-to-http
- S03-04 | route-answer-errors-in-one-shape | 서버의 오류 응답을 만들거나 상태 코드를 정할 때. service의 거절을 HTTP로 옮길 때. 앱의 \`onError\`, \`notFound\`, 검증 실패의 처리를 바꿀 때. | reviewWith: entry-log-failures-once-at-the-edge, service-return-refusals-and-throw-failures
- S03-05 | route-declare-access-on-every-operation | HTTP 주소를 새로 만들거나 누가 부를 수 있는지 바꿀 때. 요청한 사람에 따라 보이거나 바꿀 수 있는 대상이 달라질 때. | reviewWith: layer-keep-judgments-in-pure-functions, route-answer-errors-in-one-shape
- S03-06 | route-keep-each-contract-beside-its-handler | \`\*.route.ts\`에 주소를 더하거나 HTTP 계약을 적는 위치를 바꿀 때. HTTP 계약의 \`path\`를 적거나 고칠 때. | reviewWith: route-describe-each-operation-briefly, route-keep-handlers-to-http
- S03-07 | route-describe-each-operation-briefly | HTTP 계약의 \`summary\`, \`description\`, \`tags\`를 적거나 고칠 때. HTTP 계약의 \`responses\`에 응답을 더하거나 설명을 고칠 때. | reviewWith: route-answer-errors-in-one-shape, route-describe-every-field-with-an-example
- S03-08 | route-describe-every-field-with-an-example | 요청이나 응답의 스키마에 필드를 더하거나 필드의 뜻, 조건, 단위를 바꿀 때. 스키마의 \`description\`이나 \`example\`을 적거나 고칠 때. | reviewWith: comment/place-put-a-box-on-every-declaration, route-describe-each-operation-briefly, route-validate-requests-with-schemas
- S04-01 | service-finish-one-action-in-one-service | \`\_service\`에 함수를 만들거나 고칠 때. 저장한 뒤 함께 해야 하는 일을 더할 때. 타이머나 스크립트가 이미 있는 동작을 부르게 될 때. | reviewWith: route-keep-handlers-to-http, service-keep-outside-calls-out-of-transactions, service-order-the-body-by-read-save-follow-up-result
- S04-02 | service-return-refusals-and-throw-failures | service가 요청을 들어주지 못하는 경우를 표현할 때. 서버 코드에 \`throw\`, \`try\`, \`catch\`를 더하거나 지울 때. | reviewWith: route-answer-errors-in-one-shape, service-open-transactions-only-in-services
- S04-03 | service-open-transactions-only-in-services | 문장 둘 이상이 함께 저장되어야 할 때. 저장된 값을 읽어 판단한 뒤 쓸 때. 행을 잠그거나 잠그는 순서를 바꿀 때. | reviewWith: database-guard-invariants-with-constraints, service-keep-outside-calls-out-of-transactions, service-return-refusals-and-throw-failures
- S04-04 | service-keep-outside-calls-out-of-transactions | service가 메일, 파일 저장, 결제, 다른 서버를 부를 때. 저장과 바깥 호출이 함께 성공하거나 실패해야 할 때. | reviewWith: entry-log-failures-once-at-the-edge, service-open-transactions-only-in-services
- S04-05 | service-take-the-database-first-and-now-in-params | \`\_service\`나 \`\_query\` 함수의 매개변수를 정하거나 바꿀 때. 서버 코드에서 지금 시각을 읽을 때. | reviewWith: layer-create-long-lived-objects-at-the-entry, layer-keep-judgments-in-pure-functions
- S04-06 | service-order-the-body-by-read-save-follow-up-result | 쓰는 service를 만들거나 본문의 차례를 바꿀 때. service에 읽기, 바깥 호출, 커밋한 뒤의 일을 더할 때. 한 service의 본문이 분기마다 다른 일을 하게 될 때. | reviewWith: comment/place-put-one-box-on-each-service-section, service-keep-outside-calls-out-of-transactions, service-open-transactions-only-in-services
- S05-01 | database-keep-queries-free-of-judgment | \`\_query\`에 함수를 만들거나 고칠 때. SQL에 요청에서 온 값을 넣거나 조건을 선택적으로 붙일 때. | reviewWith: layer-keep-judgments-in-pure-functions, service-open-transactions-only-in-services
- S05-02 | database-collect-sql-fragments-in-one-folder | 같은 \`where\` 조건, 식, 서브쿼리를 두 번째 query에 적을 때. \`database/\_sql\`에 파일을 더하거나 옮길 때. | reviewWith: database-keep-queries-free-of-judgment
- S05-03 | database-write-tables-from-the-owner-module | \`insert\`, \`update\`, \`delete\`나 잠금이 있는 query를 만들거나 옮길 때. 한 모듈의 동작이 다른 모듈의 표를 바꾸게 될 때. | reviewWith: service-open-transactions-only-in-services
- S05-04 | database-guard-invariants-with-constraints | 표나 열을 만들거나 고칠 때. 있는지 보고 없으면 넣는 동작을 만들 때. 개수, 잔액, 재고처럼 넘으면 안 되는 값을 바꿀 때. | reviewWith: database-change-tables-in-compatible-steps, service-open-transactions-only-in-services
- S05-05 | database-change-tables-in-compatible-steps | 표 정의를 만들거나 고칠 때. migration 파일을 더하거나 고칠 때. 열이나 표를 지우거나 이름을 바꿀 때. | reviewWith: database-guard-invariants-with-constraints
- S06-01 | entry-assemble-in-app-and-start-in-main | \`app.ts\`나 \`main.ts\`를 만들거나 고칠 때. 서버에 타이머, 스크립트, 종료 처리를 더할 때.
- S06-02 | entry-log-failures-once-at-the-edge | 서버에서 오류를 로그로 남기거나 \`console\`을 쓸 때. 로그에 적는 필드를 더하거나 바꿀 때. | reviewWith: service-return-refusals-and-throw-failures
- S07-01 | tooling-block-layer-violations-with-lint | 서버 프로젝트에 \`biome\` 설정을 처음 넣거나 층의 규칙을 바꿀 때. 서버의 역할 폴더나 루트 폴더의 규칙을 바꿀 때. | reviewWith: tooling-shrink-the-exception-list
- S07-02 | tooling-shrink-the-exception-list | 이미 코드가 있는 서버에 층의 린트를 처음 켤 때. 린트의 예외 파일을 더하거나 뺄 때.