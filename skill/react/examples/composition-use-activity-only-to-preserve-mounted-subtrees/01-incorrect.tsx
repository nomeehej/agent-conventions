// 편집을 취소했다가 다시 들어가면 지난 입력이 그대로 남습니다.
return (
	<Fragment>
		<Activity mode={isEditing ? "visible" : "hidden"}>
			<ProductEditorForm />
		</Activity>
		<Activity mode={isEditing ? "hidden" : "visible"}>
			<ProductPreviewPane />
		</Activity>
	</Fragment>
);
