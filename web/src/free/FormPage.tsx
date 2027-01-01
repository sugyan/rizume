import type { ReactNode } from "react";
import { useText } from "../i18n/language";
import type { Genre } from "../routes";

/** The page of free play's form, or of what stands in its place. */
export default function FormPage({
  genre,
  children,
}: {
  genre: Genre;
  children: ReactNode;
}) {
  const t = useText();
  return (
    <main className="mx-auto max-w-2xl px-5 pt-5 pb-10 sm:pt-8">
      <h1 className="mb-4 text-center text-2xl font-bold">{t.genres[genre]}</h1>
      {children}
    </main>
  );
}
