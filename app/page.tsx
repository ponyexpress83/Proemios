import { intakePreview } from "@/lib/platform/config";
import { HomePage } from "@/components/editorial/proemios";
export default function Page() {
  return <HomePage intake={intakePreview()} />;
}
