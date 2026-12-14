import { createFileRoute } from "@tanstack/react-router";
import Game from "@/components/Game";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Star Striker — Galaga espacial" }, { name: "description", content: "Shooter espacial de 50 niveles contra naves alienígenas." }] }),
  component: Game,
});