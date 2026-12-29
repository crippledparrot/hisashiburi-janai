import type { Metadata } from "next";
import { AddShow } from "@/components/AddShow";

export const metadata: Metadata = { title: "Add a Show" };

export default function AddPage() {
  return <AddShow />;
}
