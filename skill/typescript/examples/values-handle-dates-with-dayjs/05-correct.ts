// -----------------------------------------------------------------------------------------------------------------------------------------
// 응답 시각의 표시
//
// response_date_time_minute_length  응답 시각에서 화면에 표시되는 연도부터 분까지의 글자 수입니다.
//
// @constraint  responseDateTime은 표시 타임존이 적용된 문자열로 전달되므로, 시각을 변환하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const response_date_time_minute_length = "YYYY-MM-DDTHH:mm".length;
const compactDateTime = responseDateTime.slice(0, response_date_time_minute_length).replace("T", " ");
