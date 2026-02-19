import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/atoms/button";

export interface ButtonsActionsNoResult {
  textButton: string;
  variant?: "outline" | "default";
  icon?: React.ElementType;
  idButton: string;
}

interface NoResultTableProps {
  icon?: React.ElementType;
  title: string;
  description: string;
  buttonActions?: ButtonsActionsNoResult[];
  handleActionButton?: (idButton: string) => void;
}

export default function NoResultTable({
  icon: Icon = Inbox,
  title,
  description,
  buttonActions = [],
  handleActionButton,
}: NoResultTableProps) {
  return (
    <div className="w-full">
      <div className="flex flex-col items-center justify-center gap-4 p-6 border-dashed border border-gray-200 rounded-md">
        <div className="flex flex-col items-center gap-2">
          <Icon className="size-8 text-muted-foreground" />
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <h2 className="text-xl font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          {buttonActions.map((item, index) => (
            <Button
              type="button"
              key={`button-no-result-${index}`}
              variant={item.variant}
              onClick={() => handleActionButton?.(item.idButton)}
            >
              {item.icon && <item.icon className="size-4" />}
              {item.textButton}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
