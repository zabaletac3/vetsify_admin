import TemplateAdmin from "@/components/ui/templates/admin/TemplateAdmin";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TemplateAdmin>{children}</TemplateAdmin>;
}
