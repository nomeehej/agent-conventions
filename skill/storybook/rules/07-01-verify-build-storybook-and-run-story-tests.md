---
layer: full
readWhen: 완료를 보고할 때
---

# 완료 보고 전 Storybook 빌드와 story 테스트의 수치 확인

완료 보고 전에 `storybook build`와 `vitest run --project storybook`을 실패 없이 돌립니다.
전체 story 수, `!test`로 뺀 수와 이유, 실행, 통과, 실패 수, `parameters.design` 없는 story 수를 숫자로 적습니다.

개발 서버에서 눈으로 본 결과로 대신하지 않습니다.

| 항목 | 적을 내용 |
| --- | --- |
| `storybook build` | 성공 여부를 적습니다 |
| `vitest run --project storybook` | 전체 story 수, `!test`로 뺀 수와 이유, 실행, 통과, 실패 수를 적습니다. `run` 없이 돌리면 watch 모드로 끝나지 않습니다. 바꾼 story 파일의 story가 `vitest list --project storybook` 목록에 있는지 확인합니다 |
| design 링크 | `parameters.design`이 없는 story 수를 적습니다. `코드에만 있음` 부품은 이름과 함께 따로 셉니다 |

전체 story 수는 `storybook build`가 만든 `index.json`에서 `type`이 `story`인 항목의 수입니다.
그 가운데 `tags`에 `test`가 없는 항목이 `!test`로 뺀 story입니다.
전체 story 수에서 뺀 수를 빼면 실행한 수와 같아야 합니다.
어긋나면 실행되지 않은 story를 찾습니다.

참고: [Storybook 문서: CI 실행](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon#in-ci),
[Storybook 문서: 정적 빌드](https://storybook.js.org/docs/sharing/publish-storybook).

**Incorrect 1 (개발 서버에서 본 인상으로 완료를 보고합니다):**

```text
text-field story 4개를 추가했습니다.
storybook dev에서 모두 잘 보이고 design 탭도 열립니다.
```

**Correct 1 (빌드, 테스트 실행 수, 빠진 링크를 숫자로 보고합니다):**

```text
Storybook 검증, text-field story 4개 추가
storybook build                 성공
vitest run --project storybook  전체 202, 제외 1, 실행 201, 통과 201, 실패 0
  제외                          barcode-scanner의 Scanning, 카메라 필요
  바꾼 파일                     text-field.stories.tsx의 story 4개 실행
design 링크 빠짐                0, 코드에만 있음 1(search-input)
```
