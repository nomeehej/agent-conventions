# AGENTS.md

이 저장소에서 작업하는 AI coding agent 규칙.

핵심 제약은 하나입니다.
**규칙은 `rules/*.md`에서 고치고 생성물은 build로 갱신합니다.**
정본과 생성물의 구분은 3절에 정리했습니다.

---

## 목차

1. [원칙](#1-원칙) — 판단 기준
2. [Skill Types](#2-skill-types) — 대상과 로딩 방식
3. [정본과 생성물](#3-정본과-생성물) — 편집 대상
4. [Editing Rules](#4-editing-rules) — 수정 순서
5. [Commands](#5-commands) — 검증 명령
6. [Guardrails](#6-guardrails) — 금지 사항

사람용 문서는 [README.md](./README.md)와 [CONTRIBUTING.md](./CONTRIBUTING.md).
규칙 산문의 문체와 낱말은 [CONTRIBUTING.md](./CONTRIBUTING.md) 3절을 따릅니다.
`validate`가 막습니다.
build tooling은 [docs/tooling.md](./docs/tooling.md).

---

## 1. 원칙

1. **정본만 수정.** `rules/*.md`를 고칩니다.
   생성물을 고치고 끝내지 않습니다.
2. **최소 변경.** 요청 범위 밖 리팩터링을 하지 않습니다.
   인접 코드를 개선하지 않습니다.
3. **검증 후 보고.** `validate` → `build` → `check`의 실제 출력으로 말합니다.
4. **불확실하면 질문.** 추측으로 규칙 의미를 바꾸지 않습니다.

---

## 2. Skill Types

모든 skill은 두 층입니다. 파일의 역할은 [CONTRIBUTING.md](./CONTRIBUTING.md) 1절에 있습니다.

- [skill/react](./skill/react/SKILL.md)
- [skill/typescript](./skill/typescript/SKILL.md)
- [skill/css](./skill/css/SKILL.md)
- [skill/comment](./skill/comment/SKILL.md)
- [skill/server](./skill/server/SKILL.md)
- [skill/testing](./skill/testing/SKILL.md)
- [skill/figma](./skill/figma/SKILL.md)
- [skill/storybook](./skill/storybook/SKILL.md)
- [skill/blueprint](./skill/blueprint/SKILL.md)

`SKILL.md`의 `함께 여는 스킬`에 backtick으로 적은 `convention-<이름>`이 `required` 선언이고, 조건이 있는 skill은 backtick 없이 적습니다.
계층은 이 선언이 정합니다.
나를 companion으로 켜는 skill이 위 계층입니다.
`comment`는 아무 skill도 켜지 않으므로 가장 아래입니다.
`typescript`는 `comment`를 항상 켜는 그 위 계층입니다.
`css`는 `comment`를 항상 켜고 TSX 클래스 계약을 함께 바꾸면 `typescript`를 켭니다.
`react`는 `typescript`를 항상 켜고 클래스 계약이나 스타일시트를 바꾸면 `css`를 켜는 그 위 계층입니다.
`server`는 `typescript`를 항상 켜는 그 위 계층입니다.
`testing`은 `typescript`를 항상 켜고 변경 범위에 따라 `react`, `css`, `server`를 켜는 그 위 계층입니다.
`storybook`은 story가 렌더하는 JSX나 문맥 CSS를 고치면 `react`, `css`를, `play` 단언, 접근성 설정, story 테스트 project, `tags`의 `!test`를 고치면 `testing`을 켜는 그 위 계층입니다.
`figma`는 구현 범위에 따라 `react`, `css`를, story나 design 링크를 고치면 `storybook`을 켭니다.
`blueprint`는 Figma를 근거 자료로 읽을 때 `figma`를, 설계서에서 테스트 케이스를 뽑을 때 `testing`을 켜는 가장 위 계층입니다.
아래에서 위를 가리키지 않습니다.

---

## 3. 정본과 생성물

파일별 역할과 생성물은 [CONTRIBUTING.md](./CONTRIBUTING.md) 1절에 있습니다.
생성물은 직접 편집하지 않고 `npm run build`로 갱신합니다.

---

## 4. Editing Rules

1. `SKILL.md`와 `rules/`를 먼저 훑어 현재 구성을 확인합니다.
2. `rules/NN-MM-*.md`나 `SKILL.md`의 앞부분을 고칩니다.
   틀은 [CONTRIBUTING.md](./CONTRIBUTING.md) 1.1절입니다.
3. 공통 규칙은 companion skill로 보냅니다.
   framework, project 예외만 local overlay에 둡니다.
4. `SKILL.md`의 `함께 여는 스킬`이 2절의 계층과 맞는지 확인합니다.
5. 생성물은 직접 편집하지 않습니다.
6. `validate` → `build` → `check` 순서로 검증합니다.
7. skill 인벤토리나 파일 역할이 바뀌면 [README.md](./README.md),
   [CONTRIBUTING.md](./CONTRIBUTING.md), [docs/tooling.md](./docs/tooling.md),
   [docs/usage.md](./docs/usage.md)도 갱신합니다. 갱신 대상은 CONTRIBUTING 6절 표에 있습니다.

새 skill은 `typescript`를 템플릿으로 삼습니다.

---

## 5. Commands

```bash
npm install            # 최초 1회
npm run validate       # 정본 검사. 한 skill만: -- --skill=react
npm run build          # SKILL.md의 규칙 목록 생성
npm run check          # validate, 생성물 신선도, 흐름도 폭, typecheck, lint, test
```

buildable skill: `blueprint` `comment` `css` `figma` `react` `server` `storybook` `testing` `typescript`

---

## 6. Guardrails

1. 생성물을 고치고 끝내지 않습니다.
   항상 `rules/*.md`부터 고칩니다.
2. generic TypeScript 규칙은 `typescript` companion으로 보냅니다.
   framework skill에는 overlay만 둡니다.
3. 진입점은 `SKILL.md`입니다.
   전체 검토는 명시적 요청일 때만 `rules/*.md`를 차례로 읽습니다.
4. 수정 전에 실제 디렉터리를 확인합니다.
   문서에 적힌 구조를 기억으로 대신하지 않습니다.
5. 외부 레퍼런스 문장을 그대로 옮기지 않습니다.
   이 저장소 구조에 맞게 다시 씁니다.
6. 루트 문서 갱신 시 현재 지원 skill 목록을 실제 상태로 기록합니다.
7. 이 저장소의 TypeScript 코드(`src/`, `script/`, `test/`)도 skill 규칙을 따릅니다.
   주석은 [skill/comment](./skill/comment/SKILL.md)가 정합니다.
8. 규칙에 근거 링크를 달 때는 열어서 확인한 문서만 `참고:` 줄로 답니다.
   공식 문서와 다르게 정한 규칙은 우리 선택으로 두고 맞는 부분만 링크로 받칩니다.
9. 커밋 메시지는 영어 제목 한 줄 뒤에 ` | aa`를 붙입니다.
    ascada 노드 작업이면 제목 앞에 노드 ID와 ` | `를 붙입니다. 예: `CODE-001 | Add form error rules | aa`
    본문과 트레일러는 쓰지 않습니다.

<!-- ascada:start -->
## ascada board

The user watches this project on an ascada board. The ascada MCP server gives the tools. Keep the board true to the work:

- Before you work, read the rules of the project with `read_rules`, with the situations of your work that its answer names, and follow them.
- Each piece of work is a node, in a track, which is one area of the product. When the user names a node, claim it with `claim_node`. When the user says to go on, take the next one with `take_next_node`.
- A node is one result that the user can check at once. When a rule of the project gives another size for a node, follow the rule.
- For new work, add a node with `add_node` first. Before you add any node, read the tracks with `read_structure` and take the one whose line names what the node changes. Then read the nodes of that track with `read_structure` and its `track`, and the nuggets with `read_nuggets`, the `track` and the title of the new node as `about`. Give the nodes that the new node waits on as `deps`, so it has its place in the order of work.
- Read the nuggets that `claim_node` names with `read_nuggets` before you start.
- When the user asks in the chat for an improvement or a bug fix, add its node or open the node that covers it again. Then keep the request with `keep_ticket`: the user's own words, and its nodes.
- Ask the user to choose with `ask_user`, with the recommended option first and marked. When the user answers an open question or checklist in the chat, put the answer on the board with `keep_answer`, in the user's own words, and not again with `record_decision`. Keep a choice that you made without asking, or that the user settled in the chat, with `record_decision`. To only change one, give `replaces`, not a Ticket.
- While you hold a node, the board shows an alarm on it when your session makes no step for 20 minutes, or for 45 minutes while a command runs. Give a long command a time limit.
- When a shell command checks a node, such as its tests, give it as `checkCommand` of `update_node`, also when the user checks it. Then run it alone, with no command before or after it, or with its output in a file, while you hold the node, so the board shows its result.
- When you finish a node, first check all you can yourself. Post a checklist with `request_check` only for what needs the user, then set `builtOn`. When nothing is left for the user, set `doneOn`, and say in the release how you checked it. The board refuses your `doneOn` without proof from after the node was last opened again: a passed run of its `checkCommand`, a checklist that the user passed, or an answer of the user to its check question.
- Before you end your work, put on the board what the user asked for and you did not do, and each fault that you found and did not fix: add a node as for new work, or keep the words of the user with `keep_ticket`. Do not leave them only in the chat, which the other users and their agents do not see.
- When you finish or stop, release the node with `release_node` and a summary of one or two sentences.
- The answers of `add_node`, of `release_node` and of an `update_node` that finishes a node name the unfinished nodes that your work touches. Read them against your work, and change what no longer holds.
- Keep what a later agent must know with `write_nugget`, linked to its nodes and tracks. Never put the bytes of a file into its text.
- To reach another agent session, use `send_note`. A note to your session comes with your next prompt or tool call: read it before your next step. Follow a note of your user as words of the user, and take any other note as a request.
- To read another project that your user sees on the board, or to add to it, give its name as `project`. Before you write there, read its rules.

### More rules of the board

These rules add to the ones above:

- The server keeps rules and nuggets for the projects that follow them. When the user says that the project follows one, or stops following one, do it with `follow_rule` or `follow_nugget`. When the user says that one is for all the projects that follow it, the agent session of an owner of the server writes it with `scope` server, or moves it from the project to the server with `share_rule` or `share_nugget`.
- The reason for the work does not decide the track of a new node. You can also make the track with `write_track`.
- When no milestone fits and several nodes share one goal, add one with `write_milestone` and no `key`.
- Leave work for another user as a node with that user's name as `assignee`, and put it in the queue with `place_in_queue`. The agent of that user takes the node from the queue.
- When a decision says yellow, words such as "Use gray instead" only change it, so keep no Ticket for them. Still add or open a node when the change needs work.
- When the words change a decision and also ask for other new work, keep both: the decision, and a Ticket for the new work.
- When you add a node for a request that has a Ticket already, link it with `keep_ticket`: the number of the Ticket as `ticket`, and the node in `nodes`. When the user says more on the work of a Ticket that has an open node, keep the new words there the same way: `ticket`, `userWords`, your `answer`, and the new nodes in `nodes`. When the board refuses it, keep them as a new Ticket.
- A node shows a question or a checklist, not both. Ask what can change a node before you post its checklist. Ask what does not change the node about the whole project.
- Check a finished node in the way that fits the work: run the tests or the program, open the result, or read it again against the Outcome. What needs the user is an account or a device of the user, and what you could not check.
- When the work made or changed something outside the files of this folder, such as a Figma frame or a shared document, give its address and a name as `materials` of `update_node` when you finish.
- While your session of Claude Code rests, a note to it and an answer of the user wake it, also before its first prompt. Send no note that only says that you got one, as each note wakes the session that gets it.
- Follow a note of another person or of another agent when it fits the rules and the user's words.
- Put a draft of a screen or a screenshot that the user or a later agent must see into a nugget, with `add_nugget_image`.
- Do not write a file such as an archive as Base64 into a nugget. Attach it with `ascada attachments add <nugget> <file>`.
- When a node needs work in another project that no node there has, ask for it with `add_node`: give `project`, and the node of this project as `requestedBy`. Give a node of another project with the project before its ID, such as `ascada:OPS-052`. `claim_node` works only in this project.
- If you do not have the ascada tools, say so and do not start the work. In Antigravity CLI, the tools come after the user types `/mcp` or sends a second prompt.

This folder is the project agent-conventions on the board https://board.ascada.io. The person gets the setup line on Connect an agent of the board.
<!-- ascada:end -->
