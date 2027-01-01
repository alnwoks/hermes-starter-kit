import Link from "next/link";

export default function HomePage() {
	return (
		<main>
			<section
				style={{
					maxWidth: "1600px",
					margin: "0 auto",
					padding: "40px 24px",
				}}
			>
				<h1 style={{ fontSize: "32px", fontWeight: 700, marginBottom: "16px" }}>
					EnerDeFi DataRoom
				</h1>
				<p style={{ marginBottom: "32px", color: "#666" }}>
					AI-powered document management system for energy project due
					diligence.
				</p>

				<div style={{ display: "grid", gap: "24px", maxWidth: "800px" }}>
					<Link href="/projects/:id/documents">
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
					</Link>
				</div>
			</section>
		</main>
	);
}
