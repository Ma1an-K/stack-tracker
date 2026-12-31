import { SidepotCalculator } from '@/components/calculator/SidepotCalculator';
import { GoldHeader } from '@/components/gold/GoldHeader';
import { GoldPage } from '@/components/gold/GoldPage';

export function CalculatorPage() {
  return (
    <GoldPage>
      <GoldHeader
        scene="calculator"
        title="Sidepot calculator"
        subtitle="Who wins what when several players are all in, over one runout or more."
      />
      <div className="row-in pt-5">
        <SidepotCalculator />
      </div>
    </GoldPage>
  );
}
