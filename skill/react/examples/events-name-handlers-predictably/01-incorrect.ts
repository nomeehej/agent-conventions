import type {MouseEventHandler} from "react";

// [!code error]
const onClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	toggleSelection();
};

// [!code error]
const onClick2: MouseEventHandler<HTMLButtonElement> = (event) => {
	event.preventDefault();
};
