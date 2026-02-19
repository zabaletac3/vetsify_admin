interface StructureInformationFormProps {
  SectionOne?: React.ReactNode;
  SectionTwo?: React.ReactNode;
  SectionThree?: React.ReactNode;
}

export default function StructureInformationForm({
  SectionOne,
  SectionTwo,
  SectionThree,
}: StructureInformationFormProps) {
  return (
    <div className="flex flex-col xl:flex-row gap-6 pb-4">
      <div className="flex-1 space-y-6">
        {SectionOne}
        {SectionTwo}
      </div>
      <div className="flex-1 space-y-6">{SectionThree}</div>
    </div>
  );
}
