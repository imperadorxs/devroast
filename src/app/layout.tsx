import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/navbar";
import { TRPCReactProvider } from "@/trpc/client";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
	variable: "--font-jetbrains-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "DevRoast",
	description: "DevRoast app",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="pt-BR">
			<body className={`${jetbrainsMono.variable} bg-bg-page`}>
				<TRPCReactProvider>
					<Navbar links={[{ label: "leaderboard", href: "/leaderboard" }]} />
					{children}
				</TRPCReactProvider>
			</body>
		</html>
	);
}
