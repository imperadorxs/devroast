"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type React from "react";
import { useState } from "react";
import { twMerge } from "tailwind-merge";
import { CodeEditor } from "@/components/code-editor";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { useTRPC } from "@/trpc/client";

const MAX_CHARS = 10000;

type RoastFormProps = {
	statsSlot: React.ReactNode;
	leaderboardSlot: React.ReactNode;
};

export function RoastForm({ statsSlot, leaderboardSlot }: RoastFormProps) {
	const [code, setCode] = useState("");
	const [roastMode, setRoastMode] = useState(true);

	const router = useRouter();
	const trpc = useTRPC();

	const { mutate, isPending, error } = useMutation(
		trpc.submissions.roast.mutationOptions({
			onSuccess: ({ id }) => {
				router.push(`/roast/${id}`);
			},
		})
	);

	const charCount = code.length;
	const isOverLimit = charCount > MAX_CHARS;
	const canSubmit = charCount >= 10 && !isOverLimit && !isPending;

	function handleSubmit() {
		if (!canSubmit) return;
		mutate({ code, roastMode });
	}

	return (
		<>
			{/* Code editor + char counter */}
			<div className="flex flex-col gap-1.5">
				<CodeEditor
					value={code}
					onChange={setCode}
					placeholder={"// paste your code here...\nfunction example() {\n  // ...\n}"}
					className="h-[360px] w-full"
				/>
				<div className="flex justify-end">
					<span
						className={twMerge(
							"font-mono text-xs tabular-nums transition-colors",
							isOverLimit ? "text-red-500" : "text-gray-600"
						)}
					>
						{charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
					</span>
				</div>
			</div>

			{/* Actions bar */}
			<div className="flex w-full flex-col gap-3">
				<div className="flex w-full items-center justify-between">
					<div className="flex items-center gap-4">
						<Toggle
							id="roast-mode"
							label="roast mode"
							checked={roastMode}
							onCheckedChange={setRoastMode}
							disabled={isPending}
						/>
						<span className="font-mono text-xs text-gray-600">{"// maximum sarcasm enabled"}</span>
					</div>
					<Button variant="primary" disabled={!canSubmit} onClick={handleSubmit}>
						{isPending ? "$ roasting..." : "$ roast_my_code"}
					</Button>
				</div>

				{/* Error state */}
				{error && (
					<p className="text-right font-mono text-xs text-red-500">
						{"// "}
						{error.message ?? "something went wrong. try again."}
					</p>
				)}
			</div>

			{/* Stats — injetado pelo Server Component pai */}
			{statsSlot}

			{/* Spacer */}
			<div className="h-8" />

			{/* Leaderboard — injetado pelo Server Component pai */}
			{leaderboardSlot}
		</>
	);
}
