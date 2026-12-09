import React, { useState, type ReactNode } from 'react';

export interface RemoteImageProps {
    /** 远端地址；缺省或加载失败时显示 fallback。 */
    readonly src?: string;
    readonly alt: string;
    readonly fallback: ReactNode;
    readonly className?: string;
}

function RemoteImageAttempt({
    src,
    alt,
    fallback,
    className,
}: RemoteImageProps & { readonly src: string }): React.JSX.Element {
    const [failed, setFailed] = useState(false);
    if (failed) return <>{fallback}</>;
    return (
        <img
            src={src}
            alt={alt}
            className={className}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
        />
    );
}

/**
 * 第三方远端图片（头像、工具图标）：固定不带 Referer，加载失败回退到 fallback；
 * 换一个地址即重新尝试（失败状态随 src 重置）。
 */
export function RemoteImage({
    src,
    ...props
}: RemoteImageProps): React.JSX.Element {
    if (!src) return <>{props.fallback}</>;
    return <RemoteImageAttempt key={src} src={src} {...props} />;
}
