import React, {
    useCallback, useContext, useEffect, useState,
} from 'react';
import { MapChildContext } from '@togglecorp/re-map';
import type { Map as MapboxMap } from 'mapbox-gl';

import styles from './styles.module.css';

interface MapStatusProps {
    read?: (map: MapboxMap) => unknown;
}

// Prints `read(map)` as JSON for the e2e tests. It polls because most map
// changes (feature state, images, layer order) fire no event React sees.
export function MapStatus(props: MapStatusProps) {
    const { read } = props;
    const { map, mapStyle } = useContext(MapChildContext);
    const [text, setText] = useState('');

    useEffect(
        () => {
            if (!map) {
                return undefined;
            }
            window.reMap = map;
            if (!read) {
                return undefined;
            }
            const update = () => {
                try {
                    setText(JSON.stringify(read(map)));
                } catch (error) {
                    setText(JSON.stringify({ error: String(error) }));
                }
            };
            update();
            const interval = window.setInterval(update, 100);
            return () => {
                window.clearInterval(interval);
            };
        },
        [map, read],
    );

    return (
        <pre
            className={styles.output}
            data-testid="map-status"
            data-ready={mapStyle ? 'true' : 'false'}
        >
            {text}
        </pre>
    );
}

export function useEventLog() {
    const [events, setEvents] = useState<string[]>([]);
    const log = useCallback(
        (event: string) => {
            setEvents((oldEvents) => [...oldEvents, event]);
        },
        [],
    );
    return [events, log] as const;
}

interface StoryButtonProps<NAME> {
    name: NAME;
    onClick: (name: NAME) => void;
    children: React.ReactNode;
}

// Calls onClick with its name, so stories can pass state setters as they are
export function StoryButton<NAME>(props: StoryButtonProps<NAME>) {
    const { name, onClick, children } = props;
    const handleClick = useCallback(
        () => {
            onClick(name);
        },
        [name, onClick],
    );
    return (
        <button
            type="button"
            onClick={handleClick}
        >
            {children}
        </button>
    );
}

interface EventLogProps {
    events: string[];
}

export function EventLog(props: EventLogProps) {
    const { events } = props;
    return (
        <pre className={styles.output} data-testid="events">
            {events.join('\n')}
        </pre>
    );
}
