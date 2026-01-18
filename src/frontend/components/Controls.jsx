import React, {useEffect, useState } from 'react';
import {getMeta} from '../api';

function formatDate(date, granularity) {
    if (!date) return '';
    const d = new Date(date);
    if (granularity === 'daily') {
        return d.toISOString().slice(0, 10);
    }
    return d.toISOString().slice(0, 16);
}

export default function Controls({ state, setState }) {
    const [meta, setMeta] = useState({locations: [], depths_cm: [30, 60, 100]});
    const {location, granularity, variable, depth_cm, start, end} = state;

    useEffect(() => {
        getMeta().then(setMeta).catch(console.error);
    }, []);


    const dateType = granularity === 'hourly' ? 'datetime-local' : 'date';

    function handleGranularityChange(e) {
        const newGranularity = e.target.value;
        setState(s => ({
            ...s,
            granularity: newGranularity,
            start: formatDate(s.start, newGranularity),
            end: formatDate(s.end, newGranularity),
        }));
    }

    return (
        <div style={{display: 'grid', gap: '16px'}}>
            <div>
                <label>Granularity:</label>
                <select value={granularity} onChange={handleGranularityChange}>
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                </select>
            </div>

            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr'}}>
                <div>
                    <label>Location:</label>
                    <select
                        value={location}
                        onChange={e => setState(s => ({...s, location: e.target.value}))}
                    >
                        {meta.locations.map(loc => (
                            <option key={loc} value={loc}>{loc}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label>Variable:</label>
                    <select
                        value={variable}
                        onChange={e => setState(s => ({...s, variable: e.target.value}))}
                    >
                        <option value="VW">VW</option>
                        <option value="T">T</option>
                    </select>
                </div>
            </div>

            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr'}}>
                <div>
                    <label>Depth (cm):</label>
                    <select
                        value={depth_cm}
                        onChange={e => setState(s => ({...s, depth_cm: parseInt(e.target.value)}))}
                    >
                        {meta.depths_cm.map(depth => (
                            <option key={depth} value={depth}>{depth}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label>Start:</label>
                    <input
                        type={dateType}
                        value={start}
                        onChange={e => setState(s => ({...s, start: e.target.value}))}
                    />
                </div>

                <div>
                    <label>End:</label>
                    <input
                        type={dateType}
                        value={end}
                        onChange={e => setState(s => ({...s, end: e.target.value}))}
                    />
                </div>
            </div>
        </div>
    );
}