# 주석 컨벤션 Rule Index

- Skill: `comment`
- Routing digest: `sha256:478f27e7328c143c83f82d59ce7d852993554a323cc3d2046212b299727be1ad`

## Local Rules

- C01-01 | place-write-comments-only-in-boxes | 코드에 주석을 추가하거나 옮길 때. 함수 본문, 객체의 속성, JSX 안의 주석을 고칠 때. 제외: 린트와 컴파일러의 지시만 쓰는 경우. | reviewWith: place-put-a-box-on-every-declaration
- C01-02 | place-put-a-box-on-every-declaration | 함수, 컴포넌트, 훅, service, 쿼리를 추가하거나 이름이나 하는 일을 바꿀 때. 타입, 프롭스, 스키마를 추가하거나 이름이나 필드를 바꿀 때. 제외: 내보내지 않는 한 줄 함수인 경우.
- C01-03 | place-gather-constants-under-one-box | 파일의 최상단에 상수를 추가하거나 옮길 때. 상수마다 상자를 따로 둔 파일을 고칠 때.
- C01-04 | place-put-one-box-on-each-component-section | 컴포넌트나 훅 안의 상태, ref, 조회, 핸들러, 이펙트를 추가하거나 바꿀 때. \`return\`이 표시하는 화면의 구역을 추가하거나 바꿀 때.
- C01-05 | place-put-one-box-on-each-service-section | 트랜잭션이 있고 본문이 30줄 이상인 service를 추가하거나 본문을 바꿀 때. service 본문의 상자를 추가하거나 옮길 때. | reviewWith: tag-write-facts-on-tag-lines
- C02-01 | shape-lay-out-a-box-as-title-rows-and-tags | 상자를 만들거나 모양을 고칠 때. 상자의 제목, 이름 줄, 태그 줄을 추가, 변경, 삭제할 때.
- C02-02 | shape-write-one-name-on-one-row | 상자에 이름 줄을 추가하거나 바꿀 때. 한 줄에 두 이름을 묶거나 설명을 다음 줄로 이으려 할 때.
- C03-01 | tag-write-facts-on-tag-lines | 함수, 컴포넌트, 훅의 하는 일을 상자에 적을 때. 제약, 주의, 없어질 사실을 상자에 적을 때.
- C03-02 | tag-point-to-records-with-ref | 주석에 노드, 결정, 티켓, 문서의 ID를 적을 때. 기록에 있는 설명을 주석에 옮겨 적으려 할 때.
- C03-03 | tag-justify-exceptions-with-a-checkable-reason | 규칙이 허용한 예외를 코드에 남길 때. 이미 있는 \`@exception\`의 내용을 바꿀 때.
- C03-04 | tag-show-calls-and-results-with-example | 여러 곳에서 부르는 포매터, 파서, 변환 함수를 추가하거나 결과를 바꿀 때.
- C04-01 | notation-put-units-and-ranges-in-brackets | 이름 줄에 단위, 기본값, 범위, 문자열의 형식을 적을 때. 단위가 있는 상수나 필드의 이름을 정할 때.
- C05-01 | sentence-describe-behavior-and-screen-state | 주석의 문장을 추가, 수정, 번역하거나 검토할 때.
- C05-02 | sentence-keep-one-language-and-original-names | 주석의 언어를 정하거나 번역할 때. 주석에 화면, 버튼, 상태 문구, 코드의 이름을 적을 때.
- C06-01 | omission-leave-out-what-the-code-shows | 주석에 적을 내용을 정하거나 이미 있는 주석을 검토할 때. 주석이 설명하는 코드를 고칠 때.
- C07-01 | css-put-one-box-at-the-top-of-the-file | CSS 파일에 주석을 추가하거나 바꿀 때. CSS 파일의 클래스를 추가, 삭제하거나 이름을 바꿀 때.
- C08-01 | test-keep-only-step-functions-in-test-bodies | 테스트의 본문에 주석을 추가하거나 고칠 때. 테스트의 지원 파일에 함수나 상수를 추가할 때.
- C09-01 | tooling-check-boxes-with-a-script | 프로젝트에 이 스킬을 처음 적용할 때. 주석 검사를 커밋 훅이나 CI에 추가할 때.