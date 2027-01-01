/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	images: {
		domains: ["localhost", "*.supabase.co"],
	},
	output: "standalone",
	// Ensure the app uses the App Router
	// (Next.js 14+ uses App Router by default with this config)
	// No need for pages directory - App Router is default
};

module.exports = nextConfig;
