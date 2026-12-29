import React, {
    useContext,
    useEffect,
    useRef,
    useState,
    useMemo,
    ReactPortal,
} from 'react';
import { createPortal } from 'react-dom';
import mapboxgl from 'mapbox-gl';

import { MapChildContext } from './context';

// eslint-disable-next-line @typescript-eslint/no-empty-function
const noop = () => {};

// TODO: add mapStyle if necessary
interface Props {
    children: React.ReactElement;
    coordinates: mapboxgl.LngLatLike;
    hidden: boolean;
    onHide?: () => void;
    popupOptions?: mapboxgl.PopupOptions;
    trackPointer: boolean;
}

function MapPopup(props: Props): ReactPortal {
    const { map, isMapDestroyed } = useContext(MapChildContext);
    const {
        children,
        coordinates,
        hidden = false,
        popupOptions,
        onHide,
        trackPointer = false,
    } = props;

    const popupRef = useRef<mapboxgl.Popup | null>(null);
    const coordinatesRef = useRef(coordinates);
    const onHideRef = useRef(onHide);

    const [initialPopupOptions] = useState(popupOptions);
    const [initialTrackPointer] = useState(trackPointer);

    useEffect(
        () => {
            coordinatesRef.current = coordinates;
            onHideRef.current = onHide;
        },
        [coordinates, onHide],
    );

    // Create popup <div>
    const div = useMemo(
        () => document.createElement('div'),
        [],
    );

    // Create mapbox popup and assign to popup <div>
    useEffect(
        () => {
            if (!map || hidden) {
                return noop;
            }

            const popup = new mapboxgl.Popup(initialPopupOptions);

            if (coordinatesRef.current) {
                popup.setLngLat(coordinatesRef.current);
            }
            if (initialTrackPointer) {
                popup.trackPointer();
            }

            // NOTE: removing the map also closes the popup, only report closes by the user
            const handleClose = () => {
                if (onHideRef.current && !isMapDestroyed()) {
                    onHideRef.current();
                }
            };

            popup.setDOMContent(div);
            popup.on('close', handleClose);
            popup.addTo(map);

            popupRef.current = popup;

            return () => {
                popup.off('close', handleClose);
                if (popup.isOpen()) {
                    popup.remove();
                }
                popupRef.current = null;
            };
        },
        [map, hidden, initialPopupOptions, initialTrackPointer, div, isMapDestroyed],
    );

    // Handle coordinates change
    useEffect(
        () => {
            if (!map || !popupRef.current || !coordinates || initialTrackPointer) {
                return;
            }
            popupRef.current.setLngLat(coordinates);
        },
        [map, coordinates, initialTrackPointer],
    );

    return createPortal(children, div);
}

export default MapPopup;
