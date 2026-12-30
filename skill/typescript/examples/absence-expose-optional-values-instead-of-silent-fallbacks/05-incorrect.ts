// [!code error]
const resolveRowLabel = (params: ResolveRowLabelParams) => params.label ?? params.rowLabel ?? empty_display_text;
