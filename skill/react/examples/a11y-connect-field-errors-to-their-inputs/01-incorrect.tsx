<Fragment>
	<label htmlFor={productNameInputId}>상품 이름</label>
	<input
		id={productNameInputId}
		value={props.productName}
		onChange={props.onProductNameChange}
	/>

// [!code error]
	{props.productNameError !== undefined && <p>{props.productNameError}</p>}
</Fragment>
