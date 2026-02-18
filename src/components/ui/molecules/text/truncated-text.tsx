import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/atoms/tooltip";

interface TruncatedTextProps {
  text: string;
  maxLength?: number;
  className?: string;
  children?: React.ReactNode;
}

export function TruncatedText({
  text,
  maxLength = 25,
  className,
  children,
}: TruncatedTextProps) {
  const isLongText = text.length > maxLength;
  const displayText = isLongText ? `${text.substring(0, maxLength)}...` : text;

  if (!isLongText) {
    return <>{children || displayText}</>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {children || <span className={className}>{displayText}</span>}
      </TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
}
