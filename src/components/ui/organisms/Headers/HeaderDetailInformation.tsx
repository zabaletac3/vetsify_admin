"use client";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/atoms/badge";
import { Button } from "@/components/ui/atoms/button";

export interface HeaderDetailInformationProps {
  toBack?: string;
  image?: { url?: string; icon?: React.ElementType; text?: string };
  title: string;
  description: string;
  badgeTitle: {
    variant: "destructive" | "default" | "secondary";
    text: string;
  };
  dataContent?: {
    label?: string;
    dataButton: {
      label: string;
      icon?: React.ElementType;
      variant: "outline" | "default" | "secondary" | "ghost" | "destructive";
      disabled?: boolean;
      onClick?: () => void;
    };
  }[];
}

export default function HeaderDetailInformation({
  toBack,
  image,
  title,
  description,
  badgeTitle,
  dataContent = [],
}: HeaderDetailInformationProps) {
  const router = useRouter();
  const [isErrorUrl, setIsErrorUrl] = useState(false);

  return (
    <div className="flex gap-4 items-center">
      {toBack && (
        <Button
          variant="ghost"
          className="size-10"
          onClick={() => router.push(toBack)}
        >
          <ArrowLeft className="size-4" />
        </Button>
      )}
      {image && (
        <div className="size-14 flex items-center justify-center bg-primary/50 text-foreground rounded-full overflow-hidden">
          {image.url && !isErrorUrl ? (
            <div className="relative w-full h-full">
              <Image
                src={image.url}
                alt="Avatar"
                fill
                className="object-cover rounded-full"
                onError={() => setIsErrorUrl(true)}
              />
            </div>
          ) : image.icon ? (
            <image.icon className="size-7" />
          ) : (
            <span className="text-xl font-semibold">{image.text}</span>
          )}
        </div>
      )}
      <div className="flex flex-col flex-1">
        <div className="flex items-start gap-2">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <Badge
            variant={badgeTitle.variant}
            className="text-xs font-semibold px-2 py-0"
          >
            {badgeTitle.text}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {dataContent.map((item, index) => (
        <div className="flex items-center gap-3" key={index}>
          {item.label && (
            <p className="text-sm text-muted-foreground">{item.label}:</p>
          )}
          <Button
            variant={item.dataButton.variant}
            disabled={item.dataButton.disabled}
            onClick={item.dataButton.onClick}
          >
            {item.dataButton.icon && (
              <item.dataButton.icon className="size-4" />
            )}
            {item.dataButton.label}
          </Button>
        </div>
      ))}
    </div>
  );
}
