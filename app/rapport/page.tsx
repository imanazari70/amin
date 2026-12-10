import type { Metadata } from "next";
import IntelligenceReportPage from "@/components/intelligence-report-page";

export const metadata: Metadata = {
  title: "Fullständig fastighetsrapport | BostadsKoll",
  description: "Analysera bostadens marknad, skolor, trygghet, miljörisker, mobilitet och byggnadsdata med öppna svenska datakällor.",
};

export default function ReportPage() {
  return <IntelligenceReportPage />;
}
