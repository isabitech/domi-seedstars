import React, { useState } from 'react';
import { Button, type ButtonProps } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { toast } from 'sonner';
import axiosInstance from '../../instance/axiosInstance';
import { listSheets, recordSheets, saveExcel, type ExportRecord, type ExportSpec, type Row } from '../../utils/downloads';

type Common = { label?: string; size?: ButtonProps['size'] };

const useDownload = () => {
  const [busy, setBusy] = useState(false);
  const run = async (download: () => Promise<string>) => {
    setBusy(true);
    try {
      toast.success(await download());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The download could not be completed');
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
};

const nothing = () => { throw new Error('There is nothing to download'); };

/** Downloads every record that matches the filters (not only the page on screen), or one record when `id` is given. */
export const DownloadButton: React.FC<Common & {
  spec: ExportSpec;
  id?: string;
  filters?: Record<string, string | undefined>;
  /** Added to the name of the file, e.g. the branch and the status. */
  fileName?: string;
}> = ({ spec, id, filters, fileName, label = 'Download', size }) => {
  const { busy, run } = useDownload();
  const download = async () => {
    const { data } = await axiosInstance.get(spec.url, { params: id ? { id } : filters });
    const records = data.data.records as ExportRecord[];
    if (!records.length) nothing();
    if (id) {
      await saveExcel(spec.nameOf(records[0]), recordSheets(spec, records[0]));
      return `${spec.nameOf(records[0])} downloaded`;
    }
    await saveExcel([spec.title, fileName].filter(Boolean).join(' '), listSheets(spec, records));
    return `${records.length} ${records.length === 1 ? 'record' : 'records'} downloaded`;
  };
  // Small buttons sit in table rows, where only the icon fits.
  const inRow = size === 'small' && !!id;
  return (
    <Button size={size} icon={<DownloadOutlined />} loading={busy} title={label} aria-label={label} onClick={() => run(download)}>
      {!inRow && label}
    </Button>
  );
};

/** Downloads a report table that is already on the screen. */
export const DownloadTableButton: React.FC<Common & { fileName: string; rows?: Row[] }> = ({ fileName, rows, label = 'Download', size }) => {
  const { busy, run } = useDownload();
  const download = async () => {
    if (!rows?.length) nothing();
    await saveExcel(fileName, [{ name: 'Report', rows: rows! }]);
    return 'Report downloaded';
  };
  return <Button size={size} icon={<DownloadOutlined />} loading={busy} onClick={() => run(download)}>{label}</Button>;
};
