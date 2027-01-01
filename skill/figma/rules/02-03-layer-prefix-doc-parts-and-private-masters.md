---
layer: brief
---

# 문서용 부품의 `_` 접두사와 보조 master의 `.` 접두사

다른 master 안에서만 쓰는 master는 `.`, 문서용 부품과 레이어는 `_`로 시작하고,
publish 전에 사람이 Hidden 목록에서 빠진 `_` 부품을 숨깁니다.

이름 앞 글자 하나로 publish에 나갈 부품을 가릅니다.

| 앞 글자 | 뜻 | 예 |
| --- | --- | --- |
| 없음 | 화면 파일이 쓰는 master | `select`, `date-picker` |
| `.` | 다른 master 안에서만 쓰는 보조 master | `.select/option`, `.date-picker/calendar` |
| `_` | 문서용 부품, 문서용 레이어 | `_Matrix/Label`, `_note / dated`, `_labels / select` |

publish 전에 publish 창의 Hidden 목록에 두 접두사의 부품이 모두 들었는지 확인합니다.
이 확인은 사람이 합니다. Plugin API에는 부품을 publish에서 숨기는 속성이 없기 때문입니다.
`_` 부품이 Hidden에 없으면 그 부품에 `Hide when publishing`을 켭니다.
Figma 도움말에서 `_`는 변수 컬렉션에만 안내하기 때문입니다.
Figma 도움말은 부품을 publish에서 빼는 방법으로 `.` 접두사와 우클릭 `Hide when publishing`만 안내합니다.
공식 `figma-generate-library`에서는 내부 부품에 `_`를 권하지만 이 skill은 `_`를 문서용에만 씁니다.

참고: [Figma 도움말: publish에서 숨기기](https://help.figma.com/hc/en-us/articles/360039238193).

**Incorrect 1 (보조 부품과 문서용 이름표 부품이 이름 그대로 publish에 나갑니다):**

```markdown
❖ select
  Section  select
    select
    select option          select 안에서만 쓰는 옵션 줄
    Matrix Label           행렬 이름표 부품

publish 창
  Components  select, select option, Matrix Label
```

**Correct 1 (보조 master는 `.`, 문서용 부품과 레이어는 `_`로 시작합니다):**

```markdown
❖ select
  Section  select
    select
    .select/option
    _labels / select

✱ utility
  _Matrix/Label
  _Matrix/Bracket

publish 창
  Components  select
  Hidden      .select/option, _Matrix/Label, _Matrix/Bracket
```
