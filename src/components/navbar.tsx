import Link from "next/link";
import { twMerge } from "tailwind-merge";

type NavbarProps = {
	links?: { label: string; href: string }[];
	className?: string;
};

export function Navbar({ links, className }: NavbarProps) {
	return (
		<header
			className={twMerge(
				"flex h-14 w-full items-center border-b border-border bg-bg-page px-10",
				className
			)}
		>
			<Link href="/" className="flex items-center gap-2">
				<span className="font-mono text-xl font-bold text-emerald-500">&gt;</span>
				<span className="font-mono text-lg font-medium text-zinc-100">devroast</span>
			</Link>

			<span className="flex-1" />

			{links && links.length > 0 && (
				<nav className="flex items-center gap-6">
					{links.map((link) => (
						<Link
							key={link.href}
							href={link.href}
							className="font-mono text-xs text-zinc-400 transition-colors hover:text-zinc-200"
						>
							{link.label}
						</Link>
					))}
				</nav>
			)}
		</header>
	);
}
