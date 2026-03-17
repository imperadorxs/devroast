import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import { Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { TRPCReactProvider } from "@/trpc/client";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
	variable: "--font-jetbrains-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"),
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
				<Suspense>
					<TRPCReactProvider>
						<Navbar links={[{ label: "leaderboard", href: "/leaderboard" }]} />
						{children}
					</TRPCReactProvider>
				</Suspense>
			</body>
		</html>
	);
}
