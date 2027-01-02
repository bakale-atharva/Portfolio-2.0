import { BuildingStage } from "@/concept-sites/pennard-row/components/BuildingStage";

export default function BuildingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BuildingStage />
      {children}
    </>
  );
}
