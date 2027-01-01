import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "EnerDeFi DataRoom",
	description:
		"AI-powered document management system for energy project due diligence",
};

export default function HomePage() {
	return (
		<main style={{ maxWidth: "800px", margin: "0 auto", padding: "40px 24px" }}>
			<h1 style={{ fontSize: "32px", fontWeight: 700, marginBottom: "16px" }}>
				EnerDeFi DataRoom
			</h1>
			<p style={{ marginBottom: "32px", color: "#666" }}>
				AI-powered document management system for energy project due diligence.
			</p>
			<div style={{ display: "grid", gap: "24px", maxWidth: "800px" }}>
				<a
					href="/projects/:id/documents"
					style={{
						display: "block",
						padding: "16px 24px",
						background: "#1a1a2e",
						color: "#fff",
						textDecoration: "none",
						borderRadius: "8px",
						fontWeight: 600,
					}}
				>
					Browse Projects & Documents
				</a>
			</div>
		</main>
	);
}
