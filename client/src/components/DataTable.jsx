import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { formatDate, formatValue, metricInfo } from '../utils/format';

const PAGE_SIZE = 12;

export default function DataTable({ rows, metrics, resolution }) {
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState({ key: 'time', direction: 'desc' });

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const aValue = a[sort.key];
      const bValue = b[sort.key];
      const comparison = sort.key === 'time'
        ? String(aValue).localeCompare(String(bValue))
        : (aValue ?? -Infinity) - (bValue ?? -Infinity);
      return sort.direction === 'asc' ? comparison : -comparison;
    });
  }, [rows, sort]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visibleRows = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const changeSort = key => {
    setSort(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
    setPage(0);
  };

  const SortIcon = ({ field }) => {
    if (sort.key !== field) return <ChevronsUpDown size={13} />;
    return sort.direction === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />;
  };

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>
              <button type="button" onClick={() => changeSort('time')}>
                DATE &amp; TIME <SortIcon field="time" />
              </button>
            </th>
            {metrics.map(metric => (
              <th key={metric}>
                <button type="button" onClick={() => changeSort(metric)}>
                  {metricInfo[metric].label.toUpperCase()} <SortIcon field={metric} />
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleRows.map(row => (
            <tr key={row.time}>
              <td className="date-cell">{formatDate(row.time, resolution)}</td>
              {metrics.map(metric => (
                <td key={metric}>
                  {formatValue(row[metric])} <span className="table-unit">{metricInfo[metric].unit}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {rows.length === 0 ? (
        <div className="table-empty">No observations match this selection.</div>
      ) : (
        <div className="table-pagination">
          <span>
            Showing <b>{page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, rows.length)}</b>
            {' '}of <b>{rows.length.toLocaleString()}</b> records
          </span>
          <div>
            <button type="button" disabled={page === 0} onClick={() => setPage(current => current - 1)}>
              Previous
            </button>
            <span>Page {page + 1} of {pageCount}</span>
            <button type="button" disabled={page >= pageCount - 1} onClick={() => setPage(current => current + 1)}>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
