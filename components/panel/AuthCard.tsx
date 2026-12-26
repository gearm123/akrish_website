import { PanelLogo } from "./PanelLogo";

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="on-dark flex min-h-dvh flex-col items-center justify-center gap-6 bg-ink px-4 py-8">
      <PanelLogo />
      <div className="card w-full max-w-sm border-t-4 border-t-brand p-6 text-ink [&_:focus-visible]:outline-ink">
        <h1 className="mb-4 text-xl font-black">{title}</h1>
        {children}
      </div>
    </main>
  );
}
