import * as React from "react";
import { cn } from "./utils";

export function Separator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("h-px bg-border", className)}
      {...props}
    />
  );
}