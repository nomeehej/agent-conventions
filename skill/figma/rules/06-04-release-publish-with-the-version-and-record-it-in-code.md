---
layer: full
readWhen: publish, Dev Mode 상태를 다룰 때
---

# publish 설명의 버전과 코드의 반영 버전 기록

publish는 사람이 하며 설명 첫 줄은 `DS 1.1.0`입니다.
코드에 반영하면 Storybook `brandTitle`과 PR 제목에 같은 번호를 적습니다.

publish 설명은 첫 줄에 `DS 1.1.0`을, 다음 줄부터 그 릴리스 칸의 줄을 적습니다.
이름 붙인 버전은 따로 만들지 않습니다. 설명이 버전 기록과 받는 쪽 Updates 창에 그대로 남기 때문입니다.
급한 고침 하나만 낼 때도 번호(`DS 1.0.1`)와 Changelog 줄을 씁니다.

| 누가 | 차례 |
| --- | --- |
| 릴리스 담당 | `다음` 칸에 번호와 날짜를 적고 publish 창에서 바뀐 목록과 Hidden 목록을 확인한 뒤 publish합니다. 바뀐 섹션은 Done with changes로 표시하고 맨 위에 새 `다음` 칸을 엽니다 |
| 개발 | 반영한 버전을 Storybook 제목(`brandTitle`)에 적고 그 뒤 릴리스 칸만 읽습니다. PR 제목에 `DS 1.1.0`과 부품 이름을 씁니다 |
| 화면 디자이너 | Updates 창에서 설명을 보고 받습니다. `Breaking`이 든 릴리스는 publish 전에 알림을 받습니다 |

publish는 사람이 Figma에서 직접 합니다. Plugin API에 없기 때문입니다.
Done with changes도 사람이 표시합니다.

| Dev Mode 상태 | 처리 |
| --- | --- |
| Ready for dev | 새로 그린 섹션을 개발에 넘길 때 사람이 표시합니다 |
| `Changed` | Ready for dev로 표시한 섹션을 고치면 Figma가 이 상태로 바꿉니다. 릴리스 담당은 Done with changes를 눌러 Ready for dev로 되돌립니다 |
| `Completed` | 필수로 두지 않습니다. Education, Organization, Government, Enterprise 요금제에서만 쓸 수 있기 때문입니다 |

참고: [Figma 도움말: 라이브러리 publish](https://help.figma.com/hc/en-us/articles/360025508373),
[Figma 도움말: 섹션](https://help.figma.com/hc/en-us/articles/9771500257687),
[Figma 도움말: Dev Mode 상태](https://help.figma.com/hc/en-us/articles/26781702258583).

**Incorrect 1 (publish 설명과 PR 제목에 번호가 없어 어느 판인지 알 수 없습니다):**

```markdown
publish 설명
  버튼 수정

Storybook 제목
  관리자 콘솔

PR 제목
  버튼 색 수정
```

**Correct 1 (publish 설명, Storybook, PR 제목이 같은 번호를 씁니다):**

```markdown
publish 설명
  DS 1.1.0
  loading-button  Added  제출 중 버튼 master
  select          Fixed  Hover 테두리 border/hover

Storybook 제목
  관리자 콘솔 DS 1.1.0

PR 제목
  DS 1.1.0 select Hover 테두리
```
