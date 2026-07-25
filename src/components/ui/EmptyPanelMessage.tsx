export default function EmptyPanelMessage({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl bg-[var(--card)] p-6 text-center">
      <p className="font-display italic text-lg">{title}</p>
      <p className="mt-2 text-sm text-[var(--text)]">{body}</p>
    </div>
  );
}
