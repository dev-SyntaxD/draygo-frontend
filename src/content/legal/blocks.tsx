// Small building blocks for legal copy (server-safe, no hooks). Styles: .legal-body in globals.css.

export function List({ items }: { items: React.ReactNode[] }) {
  return <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}

export function Note({ children, important = false }: { children: React.ReactNode; important?: boolean }) {
  return <div className={`legal-note${important ? " important" : ""}`}>{children}</div>;
}
