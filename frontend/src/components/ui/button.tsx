import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";
export function Button({
  asChild,
  className,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const C = asChild ? Slot.Root : "button";
  return <C className={cn("btn", className)} {...props} />;
}
