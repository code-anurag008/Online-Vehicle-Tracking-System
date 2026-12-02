import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  Calendar, 
  Truck, 
  BarChart3, 
  TrendingUp, 
  ShieldAlert, 
  CheckCircle,
  Filter
} from 'lucide-react';
import api from '../services/api';
import { Banner } from './FeedbackUI';

export default function ReportsTab() {
  const [reportType, setReportType] = useState('usage'); // 'usage' | 'alerts' | 'routes'
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState(null);
  const [summaryStats, setSummaryStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    api.getVehicles().then(setVehicles).catch(() => setFeedback({ type: 'error', message: 'Failed to load vehicles list.' }));
    api.getReportSummary().then(setSummaryStats).catch(() => setFeedback({ type: 'error', message: 'Failed to load fleet summary.' }));
  }, []);

  const validateDates = () => {
    if (startDate && endDate && startDate > endDate) {
      setFeedback({ type: 'error', message: 'Start Date cannot be after End Date.' });
      return false;
    }
    return true;
  };

  const handleGenerateReport = async () => {
    if (!validateDates()) return;
    try {
      setLoading(true);
      setFeedback(null);
      const res = await api.generateReport(reportType, selectedVehicleId, startDate, endDate);
      setReportData(res);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to generate report.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGenerateReport();
  }, [reportType, selectedVehicleId]);

  const handleExportCsv = () => {
    if (!validateDates()) return;
    const url = api.getExportCsvUrl(reportType, selectedVehicleId, startDate, endDate);
    window.open(url, '_blank');
    setFeedback({ type: 'success', message: 'CSV report download started.' });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ padding: '1.5rem', height: '100%', overflowY: 'auto' }}>
      <Banner feedback={feedback} onClose={() => setFeedback(null)} />
      {/* Header & Export Actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>Fleet Telematics Reports</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Generate and export vehicle usage, route compliance, and speed violations reports (DFD 7.0)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={handlePrint}>
            <Printer size={14} />
            <span>Print Report</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleExportCsv}>
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Fleet Overview KPI Summary Cards */}
      {summaryStats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: '#ffffff', padding: '1rem', borderRadius: 8, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>FLEET VEHICLES</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
              {summaryStats.totalVehicles}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#059669' }}>
              {summaryStats.movingVehicles} Moving &bull; {summaryStats.stoppedVehicles} Stopped
            </div>
          </div>

          <div style={{ background: '#ffffff', padding: '1rem', borderRadius: 8, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>DEFINED ROUTES</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#2563eb', marginTop: '0.25rem' }}>
              {summaryStats.totalRoutes}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Corridors monitored</div>
          </div>

          <div style={{ background: '#ffffff', padding: '1rem', borderRadius: 8, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>ACTIVE ALERTS</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: summaryStats.activeAlerts > 0 ? '#dc2626' : '#059669', marginTop: '0.25rem' }}>
              {summaryStats.activeAlerts}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Requiring operator action</div>
          </div>

          <div style={{ background: '#ffffff', padding: '1rem', borderRadius: 8, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>FLEET HEALTH</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0284c7', marginTop: '0.25rem' }}>
              99.8%
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Telematics uptime</div>
          </div>
        </div>
      )}

      {/* Filter & Parameters Card */}
      <div style={{
        background: 'var(--bg-card)',
        padding: '1.25rem',
        borderRadius: 8,
        border: '1px solid var(--border-color)',
        marginBottom: '1.5rem'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Report Category</label>
            <select 
              className="form-select"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              <option value="usage">Vehicle Mileage & Usage Summary</option>
              <option value="alerts">Speeding & Incident Violations</option>
              <option value="routes">Route Compliance & Corridor Report</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Vehicle Scope</label>
            <select 
              className="form-select"
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
            >
              <option value="All">All Fleet Vehicles</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {v.reg_no} ({v.type} - {v.driver_name})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Start Date</label>
            <input 
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">End Date</label>
            <input 
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <button className="btn btn-primary" onClick={handleGenerateReport} style={{ height: 42 }}>
            <Filter size={15} />
            <span>Generate Report</span>
          </button>
        </div>
      </div>

      {/* Report Results Table */}
      <div className="table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Generating report telemetry data...
          </div>
        ) : !reportData?.data || reportData.data.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            No records found for the specified timeframe and criteria.
          </div>
        ) : (
          <>
            {/* Table 1: Vehicle Usage & Distance Report */}
            {reportType === 'usage' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Registration No</th>
                    <th>Type</th>
                    <th>Assigned Driver</th>
                    <th>Current Status</th>
                    <th>Total Distance</th>
                    <th>Max Speed</th>
                    <th>Average Speed</th>
                    <th>Operating Hours</th>
                    <th>Alerts Count</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.data.map(v => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{v.reg_no}</td>
                      <td>{v.type}</td>
                      <td>{v.driver_name}</td>
                      <td>
                        <span className={`badge badge-${v.current_status.toLowerCase()}`}>
                          {v.current_status}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--accent-sky)' }}>{v.distance_km} km</td>
                      <td style={{ color: v.max_speed_kmh > 70 ? '#dc2626' : 'var(--text-primary)', fontWeight: 600 }}>{v.max_speed_kmh} km/h</td>
                      <td>{v.avg_speed_kmh} km/h</td>
                      <td>{v.moving_hours} hrs</td>
                      <td>
                        <span style={{ fontWeight: 700, color: v.total_alerts > 0 ? '#f43f5e' : 'var(--text-muted)' }}>
                          {v.total_alerts}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Table 2: Alerts & Violations Report */}
            {reportType === 'alerts' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Incident ID</th>
                    <th>Vehicle Reg No</th>
                    <th>Type</th>
                    <th>Driver</th>
                    <th>Alert Type</th>
                    <th>Description</th>
                    <th>Speed</th>
                    <th>Date & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.data.map(a => (
                    <tr key={a.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>#{a.id}</td>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{a.reg_no}</td>
                      <td>{a.vehicle_type}</td>
                      <td>{a.driver_name}</td>
                      <td>
                        <span className={`badge ${a.alert_type === 'Overspeed' ? 'badge-critical' : 'badge-warning'}`}>
                          {a.alert_type}
                        </span>
                      </td>
                      <td>{a.message}</td>
                      <td style={{ fontWeight: 700 }}>{a.speed ? `${a.speed.toFixed(1)} km/h` : '0.0'}</td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Table 3: Route Compliance Report */}
            {reportType === 'routes' && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Route ID</th>
                    <th>Route Corridor Name</th>
                    <th>Origin</th>
                    <th>Destination</th>
                    <th>Corridor Tolerance</th>
                    <th>Assigned Vehicle</th>
                    <th>Driver</th>
                    <th>Deviations Detected</th>
                    <th>Compliance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.data.map(r => (
                    <tr key={r.route_id}>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>#{r.route_id}</td>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{r.route_name}</td>
                      <td>{r.origin}</td>
                      <td>{r.destination}</td>
                      <td>&plusmn;{r.tolerance_meters}m</td>
                      <td style={{ fontWeight: 600 }}>{r.assigned_vehicle}</td>
                      <td>{r.driver}</td>
                      <td style={{ fontWeight: 700, color: r.deviations_detected > 0 ? '#f43f5e' : '#34d399' }}>
                        {r.deviations_detected}
                      </td>
                      <td>
                        <span className={`badge ${r.deviations_detected === 0 ? 'badge-moving' : 'badge-warning'}`}>
                          {r.compliance_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>
    </div>
  );
}
