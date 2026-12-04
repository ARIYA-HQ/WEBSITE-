import React from 'react';

function toWebP(src: string): string | null {
    if (/\.(jpe?g|png)$/i.test(src)) return src.replace(/\.(jpe?g|png)$/i, '.webp');
    return null;
}

type OptImgProps = React.ImgHTMLAttributes<HTMLImageElement> & {
    webpSrc?: string;
};

export default function OptImg({ webpSrc, src, ...rest }: OptImgProps) {
    const webp = webpSrc ?? (src ? toWebP(src) : null);
    if (!webp) return <img src={src} {...rest} />;
    return (
        <picture>
            <source srcSet={webp} type="image/webp" />
            <img src={src} {...rest} />
        </picture>
    );
}
