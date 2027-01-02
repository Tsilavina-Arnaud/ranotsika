"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/input";

export function WaterPointSwitcher({
  waterPointId,
  options,
}: {
  waterPointId: string;
  options: { id: string; name: string }[];
}) {
  const router = useRouter();

  return (
    <Select
      name="wp"
      value={waterPointId}
      onChange={(event) => router.push(`/mpitantana/filaharana?wp=${encodeURIComponent(event.target.value)}`)}
      className="w-full sm:w-64"
      aria-label="Safidio ny toerana fakana rano"
    >
      {options.map((option) => (
        <option key={option.id} value={option.id}>{option.name}</option>
      ))}
    </Select>
  );
}
