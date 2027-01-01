export const metadata = {
	title: "EnerDeFi DMS – DataRoom",
	description: "AI Document Management System",
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="en">
			<body>
				<nav
					style={{
						position: "fixed",
						top: 0,
						left: 0,
						right: 0,
						background: "#1a1a2e",
						color: "#fff",
						zIndex: 50,
					}}
				>
					<div
						style={{
							maxWidth: "1600px",
							margin: "0 auto",
							height: "64px",
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							padding: "0 24px",
						}}
					>
						<h1 style={{ fontSize: "20px", fontWeight: 600 }}>
							<a href="/">EnerDeFi DataRoom</a>
						</h1>
						<div style={{ display: "flex", gap: "32px" }}>
							<a href="/projects/:id/documents" style={{ color: "#a0a0c0" }}>
								Projects
							</a>
						</div>
					</div>
				</nav>

				<main style={{ paddingTop: "96px" }}>{children}</main>

				<footer
					style={{
						position: "fixed",
						bottom: 0,
						left: 0,
						right: 0,
						background: "#1a1a2e",
						color: "#a0a0c0",
						padding: "24px",
						fontSize: "14px",
					}}
				>
					<div style={{ maxWidth: "1600px", margin: "0 auto" }}>
						<p>EnerDeFi DMS Document Management System</p>
					</div>
				</footer>
			</body>
		</html>
	);
}
