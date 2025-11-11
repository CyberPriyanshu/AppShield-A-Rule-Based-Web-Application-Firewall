import { Card } from '../ui/card';

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ReactNode;
  gradient: string;
}

export function StatsCard({ title, value, change, icon, gradient }: StatsCardProps) {
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <Card className="relative overflow-hidden bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6 hover:scale-105 transition-all duration-300 hover:shadow-2xl group">
      {/* Gradient Background */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-10 group-hover:opacity-20 transition-opacity duration-300`} />
      
      {/* Content */}
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-3 rounded-xl bg-gradient-to-br ${gradient} shadow-lg`}>
            {icon}
          </div>
          {change !== undefined && (
            <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border-2 ${
              isPositive 
                ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                : isNegative 
                  ? 'bg-red-500/20 border-red-500/50 text-red-400'
                  : 'bg-gray-500/20 border-gray-500/50 text-gray-400'
            }`}>
              {isPositive && <span className="text-sm">↗</span>}
              {isNegative && <span className="text-sm">↘</span>}
              <span>{Math.abs(change)}%</span>
            </div>
          )}
        </div>
        
        <div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
            {title}
          </h3>
          <p className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
        </div>
      </div>

      {/* Shine Effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
      </div>
    </Card>
  );
}