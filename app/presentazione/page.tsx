import { notFound } from "next/navigation";
import TeamPresentation from "@/components/team-presentation";

export const metadata = { title: "Proemios — Presentazione team", robots: { index: false, follow: false } };

/** Presentazione interna del team: visibile solo sulle anteprime, mai sul sito di produzione. */
export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <TeamPresentation />;
}
