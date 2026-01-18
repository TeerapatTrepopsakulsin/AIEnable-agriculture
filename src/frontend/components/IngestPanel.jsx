import React, {useState, useEffect} from 'react';
import {getMeta, ingest} from '../api'

const all_columns = ['VW_30cm', 'VW_60cm', 'VW_90cm', 'VW_120cm', 'VW_150cm', 'T_30cm', 'T_60cm', 'T_90cm', 'T_120cm', "T_150cm"];
const example_row = ['0.25', '0.28', '0.30', '0.32', '0.35', '15.2', '14.8', '14.5', '14.3', '14.0'];

const hourly_placeholder = `Location Date Time ${all_columns.join(' ')} 
CAF003 09/15/2025 14:00 ${example_row.join(' ')}`;
const daily_placeholder = `Date Location ${all_columns.join(' ')} 
09/15/2025 CAF003 ${example_row.join(' ')}`;

export default function IngestPanel({ onTrain, trainingStatus }) {
    const [locations, setLocations] = useState([]);
    const [granularity, setGranularity] = useState('hourly');
    const [location, setLocation] = useState('');
    const [tsvText, setTsvText] = useState('');
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        async function fetchMeta() {
            const meta = await getMeta();
            setLocations(meta.locations);
            if (meta.locations.length > 0) {
                setLocation(meta.locations[0]);
            }
        }
        fetchMeta();
    }, []);

    async function handleSubmit(e) {
        e.preventDefault();
        if (!tsvText.trim()) {
            setStatus('Text area is empty');
            return;
        }
        setBusy(true);
        setStatus('');
        try {
            await ingest({location, granularity, tsv_text: tsvText});
            setStatus('Ingestion successful');
            setTsvText('');
        } catch (error) {
           setStatus(`Ingestion failed: ${error.message}`);
        } finally {
            setBusy(false);
        }
    }

    return (
    <div style={{ padding: 16, border: '1px solid #ccc', borderRadius: 8 }}>
      <h2>Add New Data</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <div>
            <label>Location</label><br />
            <select value={location} onChange={e => setLocation(e.target.value)} style={{ padding: 8 }}>
              {locations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
            </select>
          </div>
          <div>
            <label>Granularity</label><br />
            <select value={granularity} onChange={e => setGranularity(e.target.value)} style={{ padding: 8 }}>
              <option value="hourly">Hourly</option>
              <option value="daily">Daily</option>
            </select>
          </div>
        </div>
        <div>
          <label>TSV Data</label><br />
          <textarea
            value={tsvText}
            onChange={e => setTsvText(e.target.value)}
            placeholder={granularity === 'hourly' ? hourly_placeholder : daily_placeholder}
            style={{ width: '100%', height: 150, padding: 8, fontFamily: 'monospace' }}
          />
        </div>
        <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
          <button type="submit" disabled={busy}>Ingest Data</button>
          <button type="button" disabled={busy} onClick={onTrain}>Retrain Model</button>
          {status && <span>{status}</span>}
        </div>
      </form>
      {trainingStatus && <div style={{ marginTop: 16, padding: '12px', backgroundColor: '#f0f0f0', borderRadius: 8 }}>{trainingStatus}</div>}
    </div>
  );

}




