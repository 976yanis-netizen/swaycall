import type { ComponentPropsWithoutRef } from "react";

/** Full-bleed backgrounds stay outside. Only the content follows the page grid. */
export function MarketingContainer({
  as: Tag = "div", className = "", ...props
}: ComponentPropsWithoutRef<"div"> & { as?: "section" | "header" | "div" | "article" }) {
  return <Tag className={("mk-container " + className).trim()} {...props} />;
}
