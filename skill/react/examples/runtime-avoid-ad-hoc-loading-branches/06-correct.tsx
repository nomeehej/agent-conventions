// 예외: 결제 위젯은 금액을 마운트 때만 읽어, 재조회 중에 그리면 옛 금액으로 초기화됩니다.
if (responseOrderAmountSuspense.isFetching) return <OrderAmountLoadingScreen />;

return <PaymentWidgetSection amount={responseOrderAmountSuspense.data.confirmedAmount} />;
