import {
    useContext,
    useEffect,
    useState,
    useRef,
} from 'react';
import { Map } from 'mapbox-gl';

import { MapChildContext } from './context';

type AddImageParams = Parameters<Map['addImage']>;

type Name = NonNullable<AddImageParams[0]>;
type Img = NonNullable<AddImageParams[1]>;
type ImageOptions = NonNullable<AddImageParams[2]>;

type Props<NAME extends Name> = {
    name: NAME;
    url?: string;
    image?: Img;
    imageOptions?: ImageOptions;
    onLoad?: (loaded: boolean, name: NAME) => void;
}

function MapImage<NAME extends Name>(props: Props<NAME>) {
    const {
        map,
        mapStyle,
        isMapDestroyed,
    } = useContext(MapChildContext);

    const {
        name,
        url,
        image,
        imageOptions,
        onLoad,
    } = props;

    const onLoadRef = useRef(onLoad);

    const [initialName] = useState(name);
    const [initialUrl] = useState(url);
    const [initialImage] = useState(image);
    const [initialImageOptions] = useState(imageOptions);

    useEffect(
        () => {
            onLoadRef.current = onLoad;
        },
        [onLoad],
    );

    useEffect(
        () => {
            if (!map || !mapStyle || (!initialUrl && !initialImage)) {
                return undefined;
            }

            if (map.hasImage(initialName)) {
                // eslint-disable-next-line no-console
                console.error(`An image with name '${initialName}' already exists`);
                return undefined;
            }

            // NOTE: cleanup marks this run as stale, so a load that resolves after
            // unmount or a re-run (style change, strict mode) is ignored
            let active = true;

            if (initialUrl) {
                map.loadImage(
                    initialUrl,
                    (error, loadedImage) => {
                        if (!active || isMapDestroyed()) {
                            return;
                        }

                        if (error || !loadedImage) {
                            // eslint-disable-next-line no-console
                            console.error(error ?? `Could not load image '${initialName}'`);
                            return;
                        }

                        map.addImage(initialName, loadedImage, initialImageOptions);
                        if (onLoadRef.current) {
                            onLoadRef.current(true, initialName);
                        }
                    },
                );
            } else if (initialImage) {
                map.addImage(initialName, initialImage, initialImageOptions);
                if (onLoadRef.current) {
                    onLoadRef.current(true, initialName);
                }
            }

            return () => {
                active = false;
                if (!isMapDestroyed() && map.hasImage(initialName)) {
                    map.removeImage(initialName);
                    if (onLoadRef.current) {
                        onLoadRef.current(false, initialName);
                    }
                }
            };
        },
        [
            map, mapStyle, isMapDestroyed,
            initialName, initialImage, initialUrl, initialImageOptions,
        ],
    );

    return null;
}

export default MapImage;
