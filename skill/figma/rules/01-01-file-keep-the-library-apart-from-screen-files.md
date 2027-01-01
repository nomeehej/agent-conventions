---
layer: brief
---

# 화면 파일과 나눈 라이브러리 파일 하나에 부품 master 배치

부품 master는 라이브러리 파일에만 두고 화면 파일은 publish된 판의 인스턴스만 씁니다.
안 맞는 부품은 떼거나 복사해 고치지 않고 master의 노란 노트로 요청합니다.

라이브러리 변경이 화면 파일과 코드에 닿는 길은 publish 하나입니다.

| 파일 | 두는 항목 | 두지 않는 항목 |
| --- | --- | --- |
| 라이브러리 파일 | master, 변수와 스타일, `¶ Read me`, `¶ Changelog`, 예시 frame | 화면 |
| 화면 파일 | 라이브러리 인스턴스로 그린 화면, 화면 메모 | master, 복사한 master, 떼어 낸 인스턴스 |

- 화면에 맞지 않는 부품은 화면 파일에서 떼어 고치지 않고 라이브러리 master의 노란 노트로 요청합니다.
  노트 형식은 5.2가 정합니다.
- 화면 파일은 Libraries의 Updates 창에서 publish 설명을 보고 새 판을 받습니다.
- 화면 파일 안의 구성은 이 skill이 정하지 않습니다.

참고: [Figma 도움말: 라이브러리 publish](https://help.figma.com/hc/en-us/articles/360025508373),
[Figma 도움말: 업데이트 받기](https://help.figma.com/hc/en-us/articles/360039234193).

**Incorrect 1 (화면 파일이 master를 복사해 두고 떼어 낸 인스턴스를 고칩니다):**

```markdown
## 주문 관리 (화면 파일)

- 주문 목록
  - `order-table` 인스턴스를 떼어 내 행 높이를 48로 고침
- 부품
  - `button` master, 라이브러리에서 복사
  - `select` master, 라이브러리에서 복사해 테두리 색을 바꿈
```

**Correct 1 (master는 라이브러리에만 둡니다. 화면 파일은 publish된 판을 받습니다):**

```markdown
## DS (라이브러리 파일)

- `❖ button`, `❖ select`, `❖ order-table`의 master
- `❖ order-table` 노란 노트: 주문 관리 화면의 행 높이 48 요청. GUI 담당 디자이너 2026-11-12
- publish 설명 첫 줄 `DS 1.1.0`

## 주문 관리 (화면 파일)

- 주문 목록
  - `order-table`, `button`, `select` 인스턴스
  - Libraries의 Updates 창에서 `DS 1.1.0` 받음
```
