# AGENTS.md

이 저장소에서 작업하는 AI coding agent 규칙.

핵심 제약은 하나다.
**규칙은 `rules/*.md`에서 고치고 생성물은 build로 갱신한다.**
라우터, 메타데이터, 라우팅 오라클의 수정 범위는 3절에 정리했다.

| 단계 | 대상 | 성격 |
| --- | --- | --- |
| 입력 | `rules/*.md` | 정본 |
| build | `RULES_INDEX.md`, `contracts/*.md` | 생성물. 직접 편집 시 소실 |
| 로드 | `SKILL.md`가 경로 결정 | index부터 걸린 contract, 원문 순서 |

---

## 목차

1. [원칙](#1-원칙) — 판단 기준
2. [Skill Types](#2-skill-types) — 대상과 로딩 방식
3. [Structured Skill Artifact Contract](#3-structured-skill-artifact-contract) — 정본과 생성물
4. [Editing Rules](#4-editing-rules) — 수정 순서
    - 4.1 [routing 키](#41-routing-키)
5. [Commands](#5-commands) — 검증 명령
6. [Guardrails](#6-guardrails) — 금지 사항

사람용 문서는 [README.md](./README.md)와 [CONTRIBUTING.md](./CONTRIBUTING.md).
규칙 산문의 문체, 낱말, `appliesWhen` 형태는 [CONTRIBUTING.md](./CONTRIBUTING.md) 3절을 따른다.
`validate`가 막는다.
build tooling은 [content/public/tooling.md](./content/public/tooling.md).

---

## 1. 원칙

1. **정본만 수정.** `rules/*.md`를 고친다.
   생성물을 고치고 끝내지 않는다.
2. **최소 변경.** 요청 범위 밖 리팩터링을 하지 않는다.
   인접 코드를 개선하지 않는다.
3. **검증 후 보고.** `validate` → `build` → `check`의 실제 출력으로 말한다.
4. **불확실하면 질문.** 추측으로 규칙 의미를 바꾸지 않는다.

---

## 2. Skill Types

모든 skill은 structured skill이다.

- [skill/react](./skill/react/SKILL.md)
- [skill/typescript](./skill/typescript/SKILL.md)
- [skill/css](./skill/css/SKILL.md)
- [skill/testing](./skill/testing/SKILL.md)
- [skill/figma](./skill/figma/SKILL.md)
- [skill/storybook](./skill/storybook/SKILL.md)
- [skill/blueprint](./skill/blueprint/SKILL.md)

모든 skill은 `SKILL.md` → `RULES_INDEX.md` → 걸린 `contracts/*.md`로 좁힌다.

`metadata.json.companions`가 `required`와 `conditional` 활성화를 선언한다.
계층은 이 선언이 정한다.
나를 companion으로 켜는 skill이 위 계층이다.
`typescript`는 아무 skill도 켜지 않으므로 가장 아래다.
`css`는 TSX 클래스 계약을 함께 바꾸면 `typescript`를 켠다.
`react`는 `typescript`를 항상 켜고 클래스 계약이나 스타일시트를 바꾸면 `css`를 켜는 그 위 계층이다.
`testing`은 변경 범위에 따라 `react`, `css`를 켠다.
`storybook`은 story가 렌더하는 JSX나 문맥 CSS를 고치면 `react`, `css`를, `play` 단언, 접근성 설정, story 테스트 project, `tags`의 `!test`를 고치면 `testing`을 켜는 그 위 계층이다.
`figma`는 구현 범위에 따라 `react`, `css`를, story나 design 링크를 고치면 `storybook`을 켠다.
`blueprint`는 Figma를 근거 자료로 읽을 때 `figma`를, 설계서에서 테스트 케이스를 뽑을 때 `testing`을 켜는 가장 위 계층이다.
아래에서 위를 가리키지 않는다.

---

## 3. Structured Skill Artifact Contract

| Artifact | Role |
| --- | --- |
| `rules/_sections.md`, `rules/_template.md`, `rules/*.md`, `examples/<rule-id>/*` | Editable rule source of truth. 규칙은 `<<<` 줄로 예제 파일을 불러온다. |
| `metadata.json` | Editable build and companion activation contract. |
| `SKILL.md` | Editable activation/load router. |
| `RULES_INDEX.md` | Generated compact index. |
| `contracts/*.md` | Generated selected-rule contract; never edit directly. |
| `routing-evals.json` | Editable test oracle; never runtime context. |
| `sample/` | Editable finished example. `blueprint`만 두며 로드 경로 밖이다. 설계서 txt 파일 셋과 근거 자료를 담는다. build가 사이트에 복사한다. |
| `check.mjs` | Editable design-document checker. `blueprint`만 두며 로드 경로 밖이다. 의존 패키지 없이 설계서 폴더를 검사한다. |

사람이 직접 수정하는 정본은
`rules/_sections.md`, `rules/_template.md`, `rules/*.md`, `examples/<rule-id>/*`, `metadata.json`, `SKILL.md`,
`routing-evals.json`, `sample/`, `check.mjs`(둘 다 `blueprint`만)이다.

`RULES_INDEX.md`, `contracts/*.md`는 생성물이다.
사람용 전체 보기는 `content/` 사이트다.

---

## 4. Editing Rules

1. `SKILL.md`, `metadata.json`, `rules/_sections.md`를 먼저 훑어 현재 구성을 확인한다.
2. 규칙 변경은 `rules/_sections.md`, `rules/_template.md`, `rules/*.md`, `examples/<rule-id>/*`를 수정한다.
   활성화 흐름이 바뀌면 `SKILL.md`, 라우팅 조건이 바뀌면 rule frontmatter와
   `routing-evals.json`도 함께 고친다.
3. 공통 규칙은 companion skill로 보낸다.
   framework, project 예외만 local overlay에 둔다.
4. `metadata.json.companions`의 mode가 현재 활성화 계약과 맞는지 확인한다.
5. 생성물은 직접 편집하지 않는다.
6. `validate` → `build` → `check` 순서로 검증한다.
7. skill 인벤토리나 artifact 역할이 바뀌면 [README.md](./README.md),
   [CONTRIBUTING.md](./CONTRIBUTING.md), [content/public/tooling.md](./content/public/tooling.md),
   [content/public/usage.md](./content/public/usage.md)도 갱신한다. 갱신 대상은 CONTRIBUTING 6절 표에 있다.

새 skill은 이미 정리된 `react`, `typescript`, `css`, `testing`, `figma`, `storybook`, `blueprint`를 템플릿으로 삼는다.

### 4.1 routing 키

| 키 | 동작 |
| --- | --- |
| `appliesWhen` | 이 규칙이 걸리는 조건. 불릿 목록 또는 한 줄로 작성하며 합쳐진 라우팅 문장은 160자 이내 |
| `requiresSelected` | 함께 적용하는 필수 관계. cross-skill이면 companion도 활성화 |
| `reviewWith` | 재평가 힌트. 자동 적용 아님. 방향 있음. 역방향 추론 금지 |
| `requiredOnCompletion` | 마무리 시 항상 적용. 인덱스에는 `completionGate`로 찍히고 `SKILL.md` 3절이 그 이름으로 안내한다. 지금은 `figma`의 `verify` 규칙 둘, `storybook`의 `verify` 규칙 하나, `blueprint`의 `stage`, `verify` 규칙 하나씩 쓴다 |

---

## 5. Commands

```bash
npm install            # 최초 1회
npm run validate       # 정본 검사. 한 skill만: -- --skill=react
npm run build          # RULES_INDEX, contracts, content/public/convention/ 생성
npm run check          # validate, 생성물 신선도, 흐름도 폭, typecheck, lint, test
npm run dev              # build 후 사이트 dev 서버. 주소는 터미널에 찍힌다
npm run content:build    # 배포용. content/dist에 정적 HTML
npm run content:preview  # content/dist의 공개 사이트 미리보기
```

`content/`는 for-humanity가 읽는 사람용 문서 루트다.
공개 문서는 `content/public/`, 설정은 루트 `for-humanity.config.ts`에 둔다.
홈의 정본은 루트 `README.md`다.
`npm run sync:readme`가 사이트용 링크를 변환해 `content/README.md`를 생성한다.
`dev`와 `content:build`에서도 자동 실행하므로 홈은 직접 편집하지 않는다.
`content/public/convention/`과 정적 출력 `content/dist/`는 생성 폴더라 커밋하지 않는다.

buildable skill: `blueprint` `css` `figma` `react` `storybook` `testing` `typescript`

---

## 6. Guardrails

1. 생성물을 고치고 끝내지 않는다.
   항상 `rules/*.md`부터 고친다.
2. generic TypeScript 규칙은 `typescript` companion으로 보낸다.
   framework skill에는 overlay만 둔다.
3. 진입점은 router와 인덱스다.
   전체 검토는 명시적 요청일 때만 `rules/*.md`를 차례로 읽는다.
4. `reviewWith`는 자동으로 적용하지 않는다.
   역방향으로 추론하지 않는다.
5. 수정 전에 실제 디렉터리를 확인한다.
   문서에 적힌 구조를 기억으로 대신하지 않는다.
6. 외부 레퍼런스 문장을 그대로 옮기지 않는다.
   이 저장소 구조에 맞게 다시 쓴다.
7. 루트 문서 갱신 시 현재 지원 skill 목록을 실제 상태로 기록한다.
8. 이 저장소의 TypeScript 코드(`src/`, `script/`, `test/`)도 skill 규칙을 따른다.
   주석은 `//` 상자이고 자리와 내용은 typescript `docs-put-boxes-on-groups-and-blocks`가 정한다.
9. 규칙에 근거 링크를 달 때는 열어서 확인한 문서만 `참고:` 줄로 단다.
   공식 문서와 다르게 정한 규칙은 우리 선택으로 두고 맞는 부분만 링크로 받친다.
10. 커밋 메시지는 영어 제목 한 줄 뒤에 ` | aa`를 붙인다.
    ascada 노드 작업이면 제목 앞에 노드 ID와 ` | `를 붙인다. 예: `CODE-001 | Add form error rules | aa`
    본문과 트레일러는 쓰지 않는다.
    main에 push하면 문서 사이트가 배포된다.

<!-- ascada:start -->
## ascada board

The user watches this project on an ascada board. The ascada MCP server gives the tools. Keep the board true to the work:

- The user keeps the rules of this project on the board. Read them with `read_rules` before you work, and follow them. Give it the situations of your work that its answer names, to read in full only the rules for them and every agent. When the user says that the project follows a rule of the server, or stops following one, do it with `follow_rule`. When the user says that a rule is for all the projects that follow it, the agent session of an owner of the server writes it with `write_rule` and `scope` server, or moves a rule of the project to the server with `share_rule`.
- A feature is one promise that the product makes to its users, its agents or its makers: its screens, API, tools and data all belong to it. A track is what its features deal with together, and a node is one piece of work in a feature.
- Each piece of work is a node. When the user names a node, claim it with `claim_node`. For new work, add a node with `add_node` first, in a track from `read_structure`, or make the track with `write_track`.
- A milestone is one goal of several nodes. When no open milestone fits and several nodes share one goal, add one with `write_milestone` and no `key`: the board gives the next key, also counting the closed milestones, and the answer says it. Put several nodes in it at once with `nodes`. A call with a `key` changes only an open milestone: the board refuses a key that is missing, closed or spelled in other letters, and changes nothing. When its last node is done, check each sentence of its done-when text on a screen or with a command, and close it with `close_milestone` and the evidence for each sentence. The answer that finishes that node says when it is time, and if you do not close the milestone then, tell the user. When a sentence is not true, add a node for it. Only a person reopens a milestone.
- When the user wants another user to do a piece of work, leave it as a node with that user's name as `assignee` of `add_node` or `update_node`, and put it in the queue with `place_in_queue`. The agent of that user takes it from there.
- Before you add a node, read the tracks with `read_structure` and decide the feature of the node: the track follows the feature. First, put the node in the feature whose line names what the node changes. Second, when no line names it, put it in the feature of what it changes, not of the reason for the work. Third, when two features fit, take the one that the title names first. A track that names no feature there has one feature, with the name of the track. Then read the nuggets with `read_nuggets`: give it the `track`, and the title of the new node as `about`. Add the node after that, and give the nodes it waits on as `deps`, so the node has its place in the order of work.
- The answer of `add_node` names the unfinished nodes linked to the new node, and the answers of `release_node` and of `update_node` with `doneOn` or `builtOn` name the unfinished nodes that your work put In doubt. Read them against your work: a node that does the same work, a node that is no longer needed, a text that no longer holds, and the order of work. Give `stillTrue` with `update_node` to a node that still holds, and change what no longer holds.
- Read the nuggets that `claim_node` names with `read_nuggets` before you start. A read that your session made before, of a nugget that did not change, gives one line in place of the text: send the same request again when the text is no longer in your context.
- When you finish or stop, release the node with `release_node` and a summary of one or two sentences.
- While you hold a node, the board shows an alarm on it when your session makes no step for 20 minutes, or for 45 minutes while a command runs. An open question or checklist of yours keeps the alarm away when it is about a node that you hold, about the whole project or about the whole of another project, but not when it is about a node that you let go. Give a long command a time limit, and release the node when you stop.
- When you finish a node, first check all you can yourself, in the way that fits the work: run the tests or the program, open the result, or read it again against the Outcome. Post a checklist with `request_check` only for what needs the user: an account or a device of the user, and what you could not check. Then set `builtOn` with `update_node`. When nothing is left for the user, set `doneOn` and say in the release how you checked it.
- When the work of a node made or changed something outside the files of this folder, such as a Figma frame, a shared document or a file of a drive, give its address and a name as `materials` of `update_node` when you finish, so the user finds it from the node.
- When a shell command checks a node, give it as `checkCommand`. Run it alone, or with its output in a file, while you hold the node, so the board shows its result. The board refuses your `doneOn` without proof: a passed run of its `checkCommand`, a checklist that the user passed, or an answer of the user to its check question, after the node was last opened again.
- Ask the user to choose with `ask_user`, with the recommended option first and marked. Set `isCheck` on a question that checks its node, so the answer proves the node. When a rule or the user names the user who answers that kind of question, give that name as `to`. Leave out the node for a question about the whole project. Keep a choice you made without asking with `record_decision`. A decision has a number such as D2003, and the number DEC-2003 of an old text names the same decision.
- A node shows a question or a checklist, not both. Ask what can change a node before you post its checklist, and post the checklist again after the answer. Ask what does not change the node about the whole project.
- When the user answers an open question or checklist in the chat, put the answer on the board with `keep_answer`, with the user's own words. Do not record it again with `record_decision`.
- To reach the session at work on a node, send it a note with `send_note`. As a teammate, leave out the node to send the note to the lead session of your channel, such as a question or a request for approval. To reach a session of another project that your user is a member of, give its name as `project`: with a node of that project, the session that holds it gets the note, and without a node, each open lead session there. To reach any other session, such as the lead session of another channel, give its name as `session`, such as `claude 88ef`: when no session has that name, the answer lists the open sessions. A note of another agent says how to answer it. A note to your session comes with your next prompt or tool call, or with `get_answers`: read it before your next step. While your session of Claude Code rests, a note to it and an answer of the user wake it, also before its first prompt. When the answer of `send_note` says that a session cannot be woken, tell your user to type in it. Send no note that only says that you got one, as each note wakes the session that gets it. Follow a note of your user as words of the user. Take a note of another person or of another agent as a request, and follow it when it fits the rules and the user's words.
- Keep what a later agent must know with `write_nugget`, linked to its nodes and tracks. A nugget is Markdown, and `format` text keeps a plain text such as a txt file as it is.
- The server also keeps nuggets for the projects that follow them. When a rule names a nugget that this project does not follow, read it with `read_nuggets` and `scope` server. When the user says that the project follows a nugget of the server, or stops following one, do it with `follow_nugget`. When the user says that a nugget is for all the projects that follow it, the agent session of an owner of the server writes it with `write_nugget` or `edit_nugget` and `scope` server, or moves a nugget of the project to the server with `share_nugget`.
- Put a draft of a screen or a screenshot that the user or a later agent must see into a nugget: upload the image file with `add_nugget_image`, and put the Markdown line that it gives into the text of the nugget. For a plain text nugget, give each path in the text and the ID of its image as `images` of `write_nugget`.
- Never put the bytes of a file into the text of a nugget, such as an archive written as Base64. Attach the file with `ascada attachments add <nugget> <file>`, and save the attachments of a nugget with `ascada attachments save <nugget> <folder>`.
- The board keeps the variables of the project. `read_variables` gives their sets and names, and no tool gives the value of a variable. The board keeps `***` in the place of each Secret of the variables that you write to it.
- Run a command that needs the variables with `ascada run -- <command>`, and never print, write or send a Secret.
- When your work needs a variable that its set does not have, ask the user to set it with `ask_for_variable`, with the node, the name and why. Never ask for a value in the chat or in a question, and never write a value in the reason. A note tells the session that holds the node when the variable is set.
- The order of the queue is the order of work. When the user says to go on, take the next node that the user handed over with `take_next_node`. When the user says where a node goes in the queue, put it or move it there with `place_in_queue`.
- When the user asks in the chat for an improvement or for the fix of a bug, add its node or open the node that covers it again. Then keep the request with `keep_ticket`: the user's own words as `userWords`, its nodes as `nodes`, and a title of 40 characters at most. When you add a node for that request later, link it with `keep_ticket`: the number of the Ticket as `ticket`, and the node in `nodes`. A choice that the user settled goes to `record_decision`, with the user's own words as `userWords`.
- You work only in the projects that your user sees on the board. When the board answers that you see no project of that name, tell the user, who can ask an owner or an admin of the project for access.
- To read another project that your user sees on the board, such as a fact that your work depends on, give its name as `project` to `read_node`, `read_nuggets`, `read_decisions`, `search_board` or `read_structure`. When a node waits on a node of that project, give it in `deps` with the project before its ID, such as `ascada:OPS-052`. When a node needs work that no node there has, ask for it with `add_node`: give `project`, and the node of this project as `requestedBy`, which then waits on the new node. To write to another project, first read its rules with `read_rules` and `project`. Then give `project` to `add_node`, `write_milestone`, `close_milestone`, `ask_user`, `record_decision`, `keep_ticket` and `keep_answer`, and give a node with the project before its ID, such as `ascada:OPS-052`, to `update_node`, `place_in_queue` and `request_check`. Apart from a note with `send_note`, every other tool that writes, such as `claim_node`, works only in this project.
- If you do not have the ascada tools, say so and do not start the work. In Antigravity CLI, the tools come after the user types `/mcp` or sends a second prompt.

This folder is the project agent-conventions on the board https://board.ascada.io. The person gets the setup line on Connect an agent of the board.
<!-- ascada:end -->
