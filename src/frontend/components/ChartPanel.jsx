import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function ChartPanel({ historyRows, predRows, label, granularity }) {
    const data = useMemo(() => {
        const allTimestamps = [
            ...historyRows.map(r => new Date(r.timestamp)),
            ...predRows.map(r => new Date(r.timestamp))
        ];
        const uniqueTimestamps = [...new Set(allTimestamps.map(ts => ts.getTime()))].sort((a, b) => a-b);

        const historyMap = new Map(historyRows.map(r => [new Date(r.timestamp).getTime(), r.value]));
        const predMap = new Map(predRows.map(r => [new Date(r.timestamp).getTime(), r.value]));

        return uniqueTimestamps.map(tsMills => {
            const ts = new Date(tsMills);
            const tsLabel = granularity === 'hourly'
                ? ts.toISOString().replace('T', ' ').slice(0, 16)
                : ts.toISOString().slice(0, 10);
            return {
                timestamp: ts.toISOString(),
                tsLabel,
                history: historyMap.has(tsMills) ? historyMap.get(tsMills) : null,
                prediction: predMap.has(tsMills) ? predMap.get(tsMills) : null,
            };
        });
    }, [historyRows, predRows, granularity]);

    return (
        <ResponsiveContainer width="100%" height={400}>
            <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <XAxis
                    dataKey="tsLabel"
                    label={{ value: 'Time', position: 'insideBottom', offset: -10 }}
                />
                <YAxis label={{ value: label, angle: -90, position: 'insideLeft' }} />
                <Tooltip labelFormatter={() => ''} />
                <Legend />
                <Line
                    type="monotone"
                    dataKey="history"
                    name="History"
                    stroke="#8884d8"
                    strokeWidth={2}
                    dot={false}
                />
                <Line
                    type="monotone"
                    dataKey="prediction"
                    name="Prediction"
                    stroke="#82ca9d"
                    strokeWidth={2}
                    dot={false}
                    strokeDasharray="5 5"
                />
            </LineChart>
        </ResponsiveContainer>
    );
}