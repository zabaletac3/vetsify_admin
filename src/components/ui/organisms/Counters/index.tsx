import { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/atoms/card";

export interface CountersProps {
  title: string;
  value: number;
  footer: string;
  icon: LucideIcon;
}

export default function Counters({
  title,
  icon: Icon,
  value,
  footer,
}: CountersProps) {
  return (
    <Card className="flex flex-col max-w-64 min-w-64 h-32 gap-2 justify-center shadow-none">
      <CardHeader className="flex justify-between items-center">
        <CardTitle className="text-sm font-medium text-card-foreground">
          {title}
        </CardTitle>
        <Icon className="w-4 h-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold text-card-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{footer}</p>
      </CardContent>
    </Card>
  );
}
