import TravelTool from '@/components/site/TravelTool';
export default function Budget() {
  return (
    <>
      <TravelTool
        slug="trip-budget"
        title="Korea trip budget planner"
        description="Build an editable budget in Korean won, using your own hotel, daily spending and contingency inputs."
        places={[]}
      />
    </>
  );
}
