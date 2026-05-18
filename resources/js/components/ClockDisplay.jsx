import { useState, useEffect } from 'react';
import usePageVisible from '../hooks/usePageVisible';

export default function ClockDisplay() {
    const [time, setTime] = useState(new Date());
    const visible = usePageVisible();

    useEffect(() => {
        if (!visible) return;
        const timer = setInterval(() => setTime(new Date()), 60000);
        setTime(new Date());
        return () => clearInterval(timer);
    }, [visible]);

    const formatted = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return <span className="text-sm text-gray-500">{formatted}</span>;
}
