declare module '*.css' {
    const content: { [className: string]: string };
    export default content;
}

declare module '*.png' {
    const url: string;
    export default url;
}

declare module '*?url' {
    const url: string;
    export default url;
}

declare module '*?no-inline' {
    const url: string;
    export default url;
}
