"use client";
import { Edit2 } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/atoms/card";
import { Button } from "@/components/ui/atoms/button";

export interface ItemContent {
  title: string;
  description?: string;
}
export interface ApplicantInformationItem {
  itemOne: ItemContent;
  itemTwo?: ItemContent;
}
export interface InfoCardProps {
  mainTitle: string;
  items: ApplicantInformationItem[];
  showEditButton?: boolean;
  onEdit?: () => void;
}

export default function InfoCard({
  mainTitle,
  items,
  showEditButton = false,
  onEdit,
}: InfoCardProps) {
  return (
    <Card className="rounded-lg p-6 flex flex-col gap-6 shadow-none bg-card">
      <CardHeader className="p-0 flex flex-row justify-between items-center space-y-0">
        <div className="flex flex-1 gap-4 items-center">
          <h2 className="text-2xl font-semibold text-card-foreground">
            {mainTitle}
          </h2>
        </div>
        {showEditButton && (
          <Button variant="secondary" onClick={onEdit}>
            <Edit2 className="w-4 h-4" />
            Editar
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex-1 p-0 space-y-0">
        {items.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Sin información disponible
            </p>
          </div>
        ) : (
          items.map((item, index) => (
            <div
              key={index}
              className={`grid ${item.itemTwo ? "grid-cols-2" : "grid-cols-1"}`}
            >
              <div
                className={`p-4 border-border ${index !== items.length - 1 && "border-b"}`}
              >
                <span className="text-sm font-medium text-foreground">
                  {item.itemOne.title}
                </span>
                {item.itemOne.description && (
                  <p className="text-sm text-muted-foreground">
                    {item.itemOne.description}
                  </p>
                )}
              </div>
              {item.itemTwo && (
                <div
                  className={`p-4 border-border ${index !== items.length - 1 && "border-b"}`}
                >
                  <span className="text-sm font-medium text-foreground">
                    {item.itemTwo.title}
                  </span>
                  {item.itemTwo.description && (
                    <p className="text-sm text-muted-foreground">
                      {item.itemTwo.description}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
