// -----------------------------------------------------------------------------------------------------------------------------------------
// 결제 금액의 재조회
//
// @exception  결제 위젯에는 마운트 시점의 금액만 반영되므로, 재조회 중인 경우 위젯 대신 로딩 화면을 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
if (responseOrderAmountSuspense.isFetching) return <OrderAmountLoadingScreen />;

return <PaymentWidgetSection amount={responseOrderAmountSuspense.data.confirmedAmount} />;
