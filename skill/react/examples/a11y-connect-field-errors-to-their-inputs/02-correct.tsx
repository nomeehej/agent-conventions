<Fragment>
	<label htmlFor={productNameInputId}>상품 이름</label>
	<input
		id={productNameInputId}
		value={props.productName}
		aria-invalid={props.productNameError !== undefined}
		aria-describedby={props.productNameError === undefined ? undefined : productNameErrorId}
		onChange={props.onProductNameChange}
	/>

	{props.productNameError !== undefined && <p id={productNameErrorId}>{props.productNameError}</p>}
</Fragment>
