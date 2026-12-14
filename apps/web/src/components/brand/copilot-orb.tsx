import { cn } from "@/lib/utils";

/** Représentation visuelle du copilote : un orbe lumineux, animé discrètement. */
export function CopilotOrb({
  size = 96,
  state = "ready",
  className,
}: {
  size?: number;
  state?: "idle" | "ready" | "live";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      data-state={state}
      className={cn("sc-orb shrink-0", className)}
      style={{ width: size, height: size, ["--orb-blur" as string]: `${Math.max(4, size / 9)}px` }}
    />
  );
}
