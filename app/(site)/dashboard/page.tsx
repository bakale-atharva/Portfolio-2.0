import { EditorShell } from "./_components/EditorShell";
import { OwnerGate } from "./_components/OwnerGate";

export default function DashboardPage() {
  return (
    <OwnerGate>
      <EditorShell />
    </OwnerGate>
  );
}
