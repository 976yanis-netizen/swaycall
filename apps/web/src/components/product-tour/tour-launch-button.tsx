"use client";

import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProductTour } from "./product-tour-provider";

/** Relance la visite guidée à la demande (page « Aide et feedback »). */
export function TourLaunchButton() {
  const { start } = useProductTour();
  return (
    <Button type="button" variant="outline" size="page" onClick={start}>
      <Play /> Revoir la visite guidée
    </Button>
  );
}
