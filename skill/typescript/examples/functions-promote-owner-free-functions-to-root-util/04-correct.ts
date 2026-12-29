// [!code ++]
// util/date/format-display-date.ts

// 사용자 로케일을 따르면 목록 정렬 기준과 어긋나므로 형식을 고정합니다.
export const formatDisplayDate = (value: string): string => dayjs(value).format(date_format);
