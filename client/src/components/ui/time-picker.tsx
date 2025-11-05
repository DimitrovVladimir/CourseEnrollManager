import { useState, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  required?: boolean;
  "data-testid"?: string;
}

export function TimePicker({ value, onChange, id, required, "data-testid": dataTestId }: TimePickerProps) {
  const [hour, setHour] = useState<string>("");
  const [minute, setMinute] = useState<string>("");

  // Parse existing value
  useEffect(() => {
    if (value && value.includes(":")) {
      const [h, m] = value.split(":");
      setHour(h);
      setMinute(m);
    } else {
      setHour("");
      setMinute("");
    }
  }, [value]);

  // Update parent when hour or minute changes
  useEffect(() => {
    if (hour !== "" && minute !== "") {
      onChange(`${hour}:${minute}`);
    }
  }, [hour, minute, onChange]);

  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"));
  const minutes = ["00", "15", "30", "45"];

  return (
    <div className="flex gap-2">
      <Select value={hour} onValueChange={setHour} required={required}>
        <SelectTrigger className="w-[100px]" data-testid={dataTestId ? `${dataTestId}-hour` : undefined}>
          <SelectValue placeholder="Час" />
        </SelectTrigger>
        <SelectContent>
          {hours.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="flex items-center text-lg font-semibold">:</span>
      <Select value={minute} onValueChange={setMinute} required={required}>
        <SelectTrigger className="w-[100px]" data-testid={dataTestId ? `${dataTestId}-minute` : undefined}>
          <SelectValue placeholder="Мин" />
        </SelectTrigger>
        <SelectContent>
          {minutes.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
