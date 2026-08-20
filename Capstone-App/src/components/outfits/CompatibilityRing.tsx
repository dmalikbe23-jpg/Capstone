import { View, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { cn } from '@/utils/helpers';

interface CompatibilityRingProps {
  score: number;
  size?: number;
  className?: string;
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#C8A96E';
  if (score >= 60) return '#D4A843';
  return '#6B6B6B';
}

export function CompatibilityRing({ score, size = 80, className }: CompatibilityRingProps) {
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const color = getScoreColor(score);
  const offset = circumference * (1 - score / 100);

  return (
    <View className={cn('items-center justify-center', className)} style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#2A2A2A"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View className="absolute">
        <Text className="text-text-primary font-mono text-sm font-semibold">{score}%</Text>
      </View>
    </View>
  );
}
