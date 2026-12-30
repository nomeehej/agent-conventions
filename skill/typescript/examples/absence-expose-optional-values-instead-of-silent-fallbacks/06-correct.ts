const resolveRowLabel = (params: ResolveRowLabelParams) => {
	if (isNotNil(params.label)) return params.label;
	if (isNotNil(params.rowLabel)) return params.rowLabel;

	return empty_display_text;
};
