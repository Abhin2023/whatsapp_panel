import { useState, useEffect } from 'react';

export default function usePageVisible() {
    const [visible, setVisible] = useState(!document.hidden);

    useEffect(() => {
        const onVisibility = () => setVisible(!document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, []);

    return visible;
}
