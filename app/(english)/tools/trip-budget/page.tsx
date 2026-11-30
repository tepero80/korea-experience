import TravelTool from '@/components/site/TravelTool';
import LanguageMenu from '@/components/localized/LanguageMenu';
export default function Budget() {
  return (
    <>
      <LanguageMenu locale="en" path="/tools/trip-budget" />
      <TravelTool
        slug="trip-budget"
        title="Korea trip budget planner"
        description="Build an editable budget in Korean won, using your own hotel, daily spending and contingency inputs."
        places={[]}
      />
    </>
  );
}
