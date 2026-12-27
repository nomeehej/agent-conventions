<div
	// 예외: 배치용 래퍼가 필요하다. LegacyDatePicker가 className을 받지 않기 때문이다.
	className={clsx("ordersPage__dateField")}
>
	<LegacyDatePicker value={value} onChange={handleDatePickerChange} />
</div>
