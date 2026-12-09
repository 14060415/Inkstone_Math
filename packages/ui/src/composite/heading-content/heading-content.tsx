import React, { type PropsWithChildren, type ReactNode } from 'react';

export interface HeadingContentProps {
    readonly title: ReactNode;
    readonly description?: ReactNode;
    readonly descriptionClassName?: string;
}

/** 保留调用方的标题标签，统一说明段落与后续内容的顺序，不增加容器。 */
export function HeadingContent({
    title,
    description,
    descriptionClassName,
    children,
}: PropsWithChildren<HeadingContentProps>): React.JSX.Element {
    return (
        <>
            {title}
            {description ? (
                <p className={descriptionClassName}>{description}</p>
            ) : null}
            {children}
        </>
    );
}
