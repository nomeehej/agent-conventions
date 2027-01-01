---
layer: full
readWhen: 그 출력을 옮길 때
---

# 레이어 구조의 DOM 복제 금지

`get_design_context`의 래퍼, 절대 좌표, `rotate`, Tailwind 클래스,
`data-node-id`는 옮기지 않고 뜻을 CSS나 컴포넌트로 다시 씁니다.

이 코드는 레이어 트리를 그대로 펼친 결과라 옮기면 디자이너가 도형을 쌓은 방식이 DOM에 남기 때문입니다.
옮기기 전에 레이어 묶음이 화면에서 무엇을 하는지 한 문장으로 말합니다.
출력의 클래스는 한 개도 옮기지 않습니다.

| 출력에 보이는 내용 | 뜻 | 옮기는 법 |
| --- | --- | --- |
| 회전한 선을 감싼 `div` 여러 겹과 `img` | 구분선 | `border`, `gap` |
| `absolute`, `inset-[…]`, 좌표 | 쌓은 배치 | `flex`, `grid` 흐름 배치 |
| `w-[270px]` 같은 임의 값 Tailwind 클래스 | 샘플 크기 | 프로젝트 CSS 클래스로 바꿉니다. 크기는 9.3을 따릅니다 |
| 인라인 `svg`의 선, 사각형 | 장식 도형 | `border`, `background` |
| 자식 하나만 감싼 래퍼 | 레이어 묶음 | 없앱니다 |
| `data-node-id`, `data-name` | Figma 추적용 속성 | 지웁니다 |

참고: [Figma 문서: 사용자 지정 규칙](https://developers.figma.com/docs/figma-mcp-server/add-custom-rules/#output-rules),
[Figma 문서: 코드를 위한 파일 구조](https://developers.figma.com/docs/figma-mcp-server/structure-figma-file/).

**Incorrect 1 (회전한 선과 래퍼, 추적 속성을 그대로 옮깁니다):**

```tsx
<div className="flex gap-[12px] items-center" data-node-id="12:380">
	<p>{product.name}</p>
	<div className="flex h-[10px] items-center justify-center w-0">
		<div className="flex-none rotate-90">
			<div className="h-0 relative w-[10px]">
				<div className="absolute inset-[-1px_0_0_0]">
					<img src={imgLine94} />
				</div>
			</div>
		</div>
	</div>
	<span>{product.stock}</span>
</div>
```

**Correct 1 (구분선은 `border-left` 한 줄로 쓰고 래퍼를 걷습니다):**

```tsx
<div className={clsx("productsPage__nameRow")}>
	<p className={clsx("productsPage__name")}>{product.name}</p>
	<span className={clsx("productsPage__stock")}>{product.stock}</span>
</div>
```

```css
.productsPage__nameRow {
	display: flex;
	gap: var(--app-space-inline);
	align-items: center;
}

.productsPage__stock {
	padding-left: var(--app-space-inline);
	border-left: 1px solid var(--app-color-border);
}
```
