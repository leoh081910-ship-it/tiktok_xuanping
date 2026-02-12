import { Progress } from '@/components/ui/progress';

interface DimensionScoreBarProps {
  name: string;
  score: number;
  weight: number;
  color: string;
}

export function DimensionScoreBar({ name, score, weight, color }: DimensionScoreBarProps) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground">{score.toFixed(1)}/100</span>
      </div>
      <Progress value={score} className="h-2" style={{ backgroundColor: `${color}20` }} />
      <div className="text-xs text-muted-foreground">权重: {(weight * 100).toFixed(0)}%</div>
    </div>
  );
}
