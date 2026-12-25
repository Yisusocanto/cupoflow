'use client';

import { useLocale } from 'next-intl';
import { CfDatePicker } from './cf-date-picker';
import { CfTimePicker } from './cf-time-picker';

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface CfDateTimePickerProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (dateTimeLocal: string) => void;
  disabled?: boolean;
  stepMinutes?: number;
  todayIso?: string;
  className?: string;
}

export function CfDateTimePicker({
  id,
  ariaLabel,
  value,
  onChange,
  disabled = false,
  stepMinutes = 15,
  todayIso,
  className = '',
}: CfDateTimePickerProps) {
  const isEn = useLocale() === 'en';
  const [datePart = '', timePart = ''] = value.split('T');
  const normalizedTime = timePart.slice(0, 5);

  const handleDateChange = (nextDate: string) => {
    const fallbackTime = normalizedTime || '09:00';
    onChange(`${nextDate}T${fallbackTime}`);
  };

  const handleTimeChange = (nextTime: string) => {
    const fallbackDate = datePart || todayIso || getLocalTodayIso();
    onChange(`${fallbackDate}T${nextTime}`);
  };

  const dateLabel = isEn ? 'date' : 'fecha';
  const timeLabel = isEn ? 'time' : 'hora';
  const defaultDateLabel = isEn ? 'Date' : 'Fecha';
  const defaultTimeLabel = isEn ? 'Time' : 'Hora';

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_104px] gap-2 ${className}`}>
      <CfDatePicker
        id={id}
        ariaLabel={ariaLabel ? `${ariaLabel} (${dateLabel})` : defaultDateLabel}
        value={datePart}
        onChange={handleDateChange}
        disabled={disabled}
        todayIso={todayIso}
        compactDisplay
        placeholder={defaultDateLabel}
      />
      <CfTimePicker
        ariaLabel={ariaLabel ? `${ariaLabel} (${timeLabel})` : defaultTimeLabel}
        value={normalizedTime}
        onChange={handleTimeChange}
        disabled={disabled}
        stepMinutes={stepMinutes}
        placeholder="09:00"
        align="end"
      />
    </div>
  );
}
