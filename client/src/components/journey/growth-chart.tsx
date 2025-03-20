import { useState, useEffect } from "react";
import { Line, LineChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";

interface GrowthMetric {
  name: string;
  value: number;
  color: string;
}

interface GrowthChartProps {
  metrics: GrowthMetric[];
  title?: string;
  subtitle?: string;
  height?: number;
}

export default function GrowthChart({ 
  metrics, 
  title = "Your Growth", 
  subtitle,
  height = 300 
}: GrowthChartProps) {
  // Create 8 data points to simulate growth over time
  const [chartData, setChartData] = useState<any[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    // Generate chart data with timestamps and values
    const now = new Date();
    const data = [];
    
    // Create data points at 2-week intervals going back in time
    for (let i = 7; i >= 0; i--) {
      const date = new Date();
      date.setDate(now.getDate() - (i * 14));
      
      const dataPoint: Record<string, any> = {
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      };
      
      // Add random growth for each metric, ensuring an upward trend
      metrics.forEach(metric => {
        // For older dates, use lower values to show growth over time
        // Scale the growth factor based on current value to maintain proportion
        const baseFactor = metric.value / 100;
        const growthFactor = 0.6 + ((7 - i) / 7) * 0.4; // 0.6 to 1.0 scale
        
        dataPoint[metric.name] = Math.round(metric.value * baseFactor * growthFactor);
      });
      
      data.push(dataPoint);
    }
    
    // Ensure the last point matches the current values
    data[data.length - 1] = {
      date: 'Now',
      ...metrics.reduce((acc, metric) => {
        acc[metric.name] = metric.value;
        return acc;
      }, {} as Record<string, number>)
    };
    
    setChartData(data);
    
    // Trigger animations after a delay
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 500);
    
    return () => clearTimeout(timer);
  }, [metrics]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        {subtitle && (
          <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
        )}
      </CardHeader>
      <CardContent>
        <motion.div 
          className="w-full h-full"
          initial={{ opacity: 0, y: 20 }}
          animate={{ 
            opacity: isVisible ? 1 : 0,
            y: isVisible ? 0 : 20
          }}
          transition={{ duration: 0.8 }}
        >
          <ResponsiveContainer width="100%" height={height}>
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 30, left: 0, bottom: 30 }}
            >
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
              <XAxis 
                dataKey="date" 
                axisLine={false}
                tickLine={false}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false}
                width={35}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--background)",
                  borderColor: "var(--border)",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
                }}
              />
              <Legend verticalAlign="top" height={36} />
              
              {metrics.map((metric, index) => (
                <Line
                  key={metric.name}
                  isAnimationActive={true}
                  animationDuration={1500}
                  animationEasing="ease-out"
                  animationBegin={index * 300}
                  type="monotone"
                  dataKey={metric.name}
                  name={metric.name}
                  stroke={metric.color}
                  strokeWidth={3}
                  dot={{ r: 4, stroke: metric.color, fill: "white", strokeWidth: 2 }}
                  activeDot={{ r: 6, stroke: metric.color, strokeWidth: 2, fill: metric.color }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </CardContent>
    </Card>
  );
}