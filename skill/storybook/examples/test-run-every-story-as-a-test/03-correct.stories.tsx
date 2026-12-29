// src/component/widget/barcode-scanner/barcode-scanner.stories.tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { BarcodeScanner } from "@/component/widget/barcode-scanner/barcode-scanner";

const meta = {
	title: "component/widget/barcode-scanner",
	component: BarcodeScanner,
	args: { onScan: fn() },
} satisfies Meta<typeof BarcodeScanner>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스캔 화면의 story
//
// @exception  테스트 브라우저에는 카메라가 없어 스캔 화면이 표시되지 않으므로, 테스트에서 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Scanning: Story = {
	// [!code ++]
	tags: ["!test"],
};
