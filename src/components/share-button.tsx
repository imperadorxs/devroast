"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type ShareButtonProps = {
	url: string;
};

export function ShareButton({ url }: ShareButtonProps) {
	const [copied, setCopied] = useState(false);

	async function handleShare() {
		await navigator.clipboard.writeText(url);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}

	return (
		<Button variant="outline" size="sm" onClick={handleShare} aria-label="Copy share link">
			{copied ? <Check size={13} /> : <Share2 size={13} />}
			{copied ? "copied!" : "share"}
		</Button>
	);
}
