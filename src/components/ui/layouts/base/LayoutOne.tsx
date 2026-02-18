import { ReactNode } from "react";

interface LayoutOneProps {
  header: ReactNode;
  sidebar: ReactNode;
  content: ReactNode;
}

export default function LayoutOne({
  header,
  sidebar,
  content,
}: LayoutOneProps) {
  return (
    <div className="flex h-screen">
      <aside className="h-full">{sidebar}</aside>
      <div className="flex flex-col w-full">
        <header className="p-4 border-b">{header}</header>
        <main className="overflow-auto flex-1">{content}</main>
      </div>
    </div>
  );
}
