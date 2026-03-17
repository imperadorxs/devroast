import { CodeBlock } from "@/components/code-block";
import { Navbar } from "@/components/navbar";
import { AnalysisCard } from "@/components/ui/analysis-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DiffLine } from "@/components/ui/diff-line";
import { ScoreRing } from "@/components/ui/score-ring";
import { Toggle } from "@/components/ui/toggle";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<section className="flex flex-col gap-4">
			<h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500">
				{title}
			</h2>
			<div className="flex flex-wrap items-center gap-3">{children}</div>
		</section>
	);
}

function Divider({ label }: { label: string }) {
	return (
		<div className="flex items-center gap-4">
			<span className="font-mono text-lg font-semibold text-zinc-100">{label}</span>
			<div className="h-px flex-1 bg-border" />
		</div>
	);
}

const sampleCode = `function calculateTotal(items) {
  var total = 0;
  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }
  return total;
}`;

export default async function ComponentsPage() {
	return (
		<div className="min-h-screen bg-bg-page px-12 py-16">
			<div className="mx-auto flex max-w-4xl flex-col gap-16">
				<div className="flex flex-col gap-2">
					<h1 className="font-mono text-2xl font-semibold text-zinc-100">UI Components</h1>
					<p className="font-mono text-sm text-zinc-500">
						Página de referência visual de todos os componentes e suas variantes.
					</p>
				</div>

				{/* Button */}
				<div className="flex flex-col gap-8">
					<Divider label="Button" />
					<Section title="variant">
						<Button variant="primary">primary</Button>
						<Button variant="secondary">secondary</Button>
						<Button variant="outline">outline</Button>
						<Button variant="ghost">ghost</Button>
						<Button variant="danger">danger</Button>
					</Section>
					<Section title="size">
						<Button size="sm">small</Button>
						<Button size="md">medium</Button>
						<Button size="lg">large</Button>
					</Section>
					<Section title="disabled">
						<Button variant="primary" disabled>
							primary
						</Button>
						<Button variant="secondary" disabled>
							secondary
						</Button>
						<Button variant="outline" disabled>
							outline
						</Button>
						<Button variant="ghost" disabled>
							ghost
						</Button>
						<Button variant="danger" disabled>
							danger
						</Button>
					</Section>
				</div>

				{/* Badge */}
				<div className="flex flex-col gap-8">
					<Divider label="Badge" />
					<Section title="severity">
						<Badge severity="critical" label="critical" />
						<Badge severity="warning" label="warning" />
						<Badge severity="good" label="good" />
					</Section>
					<Section title="long label">
						<Badge severity="critical" label="needs_serious_help" />
						<Badge severity="warning" label="could_be_better" />
						<Badge severity="good" label="surprisingly_decent" />
					</Section>
				</div>

				{/* Toggle */}
				<div className="flex flex-col gap-8">
					<Divider label="Toggle" />
					<Section title="states">
						<Toggle id="toggle-on" defaultChecked label="roast mode" />
						<Toggle id="toggle-off" label="roast mode" />
					</Section>
					<Section title="no label">
						<Toggle id="toggle-nolabel-on" defaultChecked />
						<Toggle id="toggle-nolabel-off" />
					</Section>
					<Section title="disabled">
						<Toggle id="toggle-disabled-on" defaultChecked disabled label="roast mode" />
						<Toggle id="toggle-disabled-off" disabled label="roast mode" />
					</Section>
				</div>

				{/* AnalysisCard */}
				<div className="flex flex-col gap-8">
					<Divider label="AnalysisCard" />
					<Section title="critical">
						<AnalysisCard.Root className="w-full max-w-lg">
							<AnalysisCard.Header>
								<Badge severity="critical" label="critical" />
							</AnalysisCard.Header>
							<AnalysisCard.Title>using var instead of const/let</AnalysisCard.Title>
							<AnalysisCard.Description>
								the var keyword is function-scoped rather than block-scoped, which can lead to
								unexpected behavior and bugs. modern javascript uses const for immutable bindings
								and let for mutable ones.
							</AnalysisCard.Description>
						</AnalysisCard.Root>
					</Section>
					<Section title="warning">
						<AnalysisCard.Root className="w-full max-w-lg">
							<AnalysisCard.Header>
								<Badge severity="warning" label="warning" />
							</AnalysisCard.Header>
							<AnalysisCard.Title>no error handling in async calls</AnalysisCard.Title>
							<AnalysisCard.Description>
								missing try/catch around async operations means errors will be swallowed silently.
								always handle promise rejections explicitly.
							</AnalysisCard.Description>
						</AnalysisCard.Root>
					</Section>
					<Section title="good">
						<AnalysisCard.Root className="w-full max-w-lg">
							<AnalysisCard.Header>
								<Badge severity="good" label="good" />
							</AnalysisCard.Header>
							<AnalysisCard.Title>good use of early returns</AnalysisCard.Title>
							<AnalysisCard.Description>
								function exits early on invalid input, reducing nesting and improving readability.
							</AnalysisCard.Description>
						</AnalysisCard.Root>
					</Section>
				</div>

				{/* CodeBlock */}
				<div className="flex flex-col gap-8">
					<Divider label="CodeBlock" />
					<Section title="with filename">
						<CodeBlock.Root className="w-full">
							<CodeBlock.Header>
								<CodeBlock.Filename>calculate.js</CodeBlock.Filename>
							</CodeBlock.Header>
							<CodeBlock.Content code={sampleCode} lang="javascript" />
						</CodeBlock.Root>
					</Section>
					<Section title="without filename">
						<CodeBlock.Root className="w-full">
							<CodeBlock.Header />
							<CodeBlock.Content code={sampleCode} lang="javascript" />
						</CodeBlock.Root>
					</Section>
				</div>

				{/* DiffLine */}
				<div className="flex flex-col gap-8">
					<Divider label="DiffLine" />
					<Section title="types">
						<div className="w-full overflow-hidden rounded border border-border">
							<DiffLine.Root type="removed">
								<DiffLine.Prefix type="removed" />
								<DiffLine.Code type="removed">var total = 0;</DiffLine.Code>
							</DiffLine.Root>
							<DiffLine.Root type="added">
								<DiffLine.Prefix type="added" />
								<DiffLine.Code type="added">const total = 0;</DiffLine.Code>
							</DiffLine.Root>
							<DiffLine.Root type="context">
								<DiffLine.Prefix type="context" />
								<DiffLine.Code type="context">
									{"for (let i = 0; i < items.length; i++) {"}
								</DiffLine.Code>
							</DiffLine.Root>
							<DiffLine.Root type="removed">
								<DiffLine.Prefix type="removed" />
								<DiffLine.Code type="removed">{"  total = total + items[i].price;"}</DiffLine.Code>
							</DiffLine.Root>
							<DiffLine.Root type="added">
								<DiffLine.Prefix type="added" />
								<DiffLine.Code type="added">{"  total += items[i].price;"}</DiffLine.Code>
							</DiffLine.Root>
							<DiffLine.Root type="context">
								<DiffLine.Prefix type="context" />
								<DiffLine.Code type="context">{"}"}</DiffLine.Code>
							</DiffLine.Root>
						</div>
					</Section>
				</div>

				{/* Navbar */}
				<div className="flex flex-col gap-8">
					<Divider label="Navbar" />
					<Section title="with links">
						<Navbar links={[{ label: "leaderboard", href: "/leaderboard" }]} className="w-full" />
					</Section>
					<Section title="no links">
						<Navbar className="w-full" />
					</Section>
				</div>

				{/* ScoreRing */}
				<div className="flex flex-col gap-8">
					<Divider label="ScoreRing" />
					<Section title="scores">
						<ScoreRing score={2.1} />
						<ScoreRing score={3.5} />
						<ScoreRing score={5.0} />
						<ScoreRing score={7.8} />
						<ScoreRing score={9.2} />
					</Section>
					<Section title="sizes">
						<ScoreRing score={6.5} size={100} />
						<ScoreRing score={6.5} size={140} />
						<ScoreRing score={6.5} size={180} />
					</Section>
				</div>
			</div>
		</div>
	);
}
