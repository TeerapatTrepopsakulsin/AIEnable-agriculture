import React, {useEffect, useState} from 'react';
import Controls from './components/Controls';
import ChartPanel from './components/ChartPanel';
import IngestPanel from './components/IngestPanel';
import {getData, trainModel, predict} from "./api";

function formatDate(date, granularity) {
    const d = new Date(date);
    if (granularity === 'daily') {
        return d.toISOString().slice(0, 10);
    }
    return d.toISOString().slice(0, 16);
}

export default function App() {
    const [state, setState] = useState({
        granularity: 'hourly',
        location: 'CAF003',
        variable: 'VW',
        depth_cm: 30,
        start: '',
        end: '',
    });
    const [history, setHistory] = useState([]);
    const [preds, setPreds] = useState([]);
    const [trainingStatus, setTrainingStatus] = useState(null);

    // async function load() {
    //     const { granularity, location, variable, depth_cm, start, end } = state;
    
    //     setHistory([]);
    //     setPreds([]);
    
    //     const histRes = await getData({ granularity, location, variable, depth_cm, start, end });
    //     setHistory(histRes.data);
    
    //     if (histRes.rows.length > 0) {
    //         if (!start || !end) {
    //             const firstDate = new Date(histRes.row[0].timestamp);
    //             const lastDate = new Date(histRes.rows[histRes.rows.length - 1].timestamp);
    //             setState(s => ({
    //                 ...s,
    //                 start: formatDate(firstDate, granularity),
    //                 end: formatDate(lastDate, granularity),
    //             }));
    //         }
    //         const lastHistDate = new Date(histRes.rows)
    //         const endDate = new Date(end);
    
    //         if (endDate > lastHistDate) {
    //             const timeDiff = endDate.getTime() - lastHistDate.getTime();
    //             const steps = Math.ceil(timeDiff / (1000 * 60 * (granularity === 'hourly' ? 60 : 1440)));
    
    //             if (step > 0) {
    //                 const predRes = await predict({ location, granularity, variable, depth_cm, steps});
    //                 setPreds(predRes.rows);
    //             }
    //         }
    //     }
    // })

    async function load() {
        const { granularity, location, variable, depth_cm, start, end } = state;

        setHistory([]);
        setPreds([]);

        try {
            const histRes = await getData({ granularity, location, variable, depth_cm, start, end });
            const historyData = histRes.data || histRes.rows || [];
            setHistory(Array.isArray(historyData) ? historyData : []);

            if (historyData.length > 0) {
                if (!start || !end) {
                    const firstDate = new Date(historyData[0].timestamp);
                    const lastDate = new Date(historyData[historyData.length - 1].timestamp);
                    setState(s => ({
                        ...s,
                        start: formatDate(firstDate, granularity),
                        end: formatDate(lastDate, granularity),
                    }));
                }
                const lastHistDate = new Date(historyData[historyData.length - 1].timestamp);
                const endDate = new Date(end);

                if (endDate > lastHistDate) {
                    const timeDiff = endDate.getTime() - lastHistDate.getTime();
                    const steps = Math.ceil(timeDiff / (1000 * 60 * (granularity === 'hourly' ? 60 : 1440)));
                    if (steps > 0) {
                        const predRes = await predict({ location, granularity, variable, depth_cm, steps });
                        const predData = (predRes?.rows || predRes?.data || predRes || []).map(d => ({
                            timestamp: d.timestamp,
                            value: d.yhat || d.value
                        }));
                        
                        setPreds(Array.isArray(predData) ? predData : []);
                    }
                }
            }
        } catch (error) {
            console.error('Error loading data:', error);
            setHistory([]);
            setPreds([]);
        }
    }


    async function handleTrain() {
        const { granularity, location, variable, depth_cm, start, end } = state;
        setTrainingStatus('Training in progress...');
        try {
            const res = await trainModel({ granularity, location, variable, depth_cm, start, end });
            setTrainingStatus(`Training completed: ${res.detail}`);

        } catch (error) {
            setTrainingStatus(`Training failed: ${error.message}`);
        }
    }

    useEffect(() => {
        load();
    }, [state.granularity, state.location, state.variable, state.depth_cm, state.start, state.end]);

    return (
    <div style={{ maxWidth: 1200, margin: '24px auto', padding: 16 }}>
      <h1>AI in Agriculture</h1>
      
      <Controls state={state} setState={setState} />

      <div style={{ marginTop: 16, display: 'flex', gap: 16, alignItems: 'center' }}>
        <button onClick={load}>Reload History</button>
        <span style={{ opacity: 0.7 }}>
          Showing {history.length} history points and {preds.length} forecast points
        </span>
        {state.start && state.end && (
          <span style={{ opacity: 0.7 }}> 
            from {state.start.replace('T', ' ')} to {state.end.replace('T', ' ')}
          </span>
        )}
      </div>

      <div style={{ marginTop: 16 }}>
        <ChartPanel
          historyRows={history}
          predRows={preds}
          label={`${state.location} ${state.variable}_${state.depth_cm}cm`}
          granularity={state.granularity}
        />
      </div>

      <div style={{ marginTop: 24 }}>
        <IngestPanel onTrain={handleTrain} trainingStatus={trainingStatus} />
      </div>
    </div>
  );

}
