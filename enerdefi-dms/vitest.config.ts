import { defineConfig } from "vitest/config";

export default defineConfig({
	esbuild: { jsx: "automatic" },
	test: {
		coverage: {
			provider: "v8",
			reporter: ["text", "lcov"],
			reportsDirectory: "./coverage",
			include: ["packages/*/src/**", "apps/*/src/**"],
		},
		projects: [
			{
				esbuild: { jsx: "automatic" },
				test: {
					name: "unit",
					environment: "node",
					include: [
						"packages/*/src/**/*.test.ts",
						"packages/*/src/**/*.test.tsx",
						"apps/*/src/**/*.test.ts",
						"apps/*/src/**/*.test.tsx",
						"tests/unit/**/*.test.ts",
					],
				},
			},
			{
				test: {
					name: "integration",
					environment: "node",
					include: ["tests/integration/**/*.test.ts"],
				},
			},
		],
	},
});
