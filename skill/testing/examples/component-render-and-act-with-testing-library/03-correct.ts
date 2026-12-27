// test/_fixture/component-setup.ts
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// [!code ++]
afterEach(() => {
	cleanup();
});
