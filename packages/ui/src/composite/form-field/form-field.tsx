import React, { type ReactNode } from 'react';
import clsx from 'clsx';
import styles from './form-field.module.css';

interface FormFieldBaseProps {
    readonly label: ReactNode;
    /** 只画星号（对读屏隐藏）；必填语义由控件自身的 `required` / `aria-required` 表达。 */
    readonly required?: boolean;
    /** 标签后的弱提示，如「选填」「可多选」。 */
    readonly hint?: ReactNode;
    /** 有值时渲染为 `role="alert"` 的错误文字。 */
    readonly error?: ReactNode;
    /** 错误文字的 id，调用方把它挂到控件的 `aria-describedby` 上。 */
    readonly errorId?: string;
    readonly className?: string;
    readonly children: ReactNode;
}

interface SingleControlProps extends FormFieldBaseProps {
    /** 单个控件：标签用 `<label htmlFor>` 指向控件 id。 */
    readonly htmlFor: string;
}

interface GroupProps extends FormFieldBaseProps {
    /** 一组控件（复选框组等）：渲染为 `<fieldset>` + `<legend>`。 */
    readonly group: true;
    readonly disabled?: boolean;
}

export type FormFieldProps = SingleControlProps | GroupProps;

/**
 * 字段的错误文字（`role="alert"`）：FormField 的 `error` 用它渲染；错误要贴在字段内某一行旁边
 * （如键值列表里重名的那一行）时单独使用，与 FormField 的错误同一套外观。
 */
export function FormFieldError({
    id,
    className,
    children,
}: {
    /** 调用方把它挂到相关控件的 `aria-describedby` 上。 */
    readonly id?: string;
    readonly className?: string;
    readonly children: ReactNode;
}): React.JSX.Element {
    return (
        <p className={clsx(styles.error, className)} id={id} role="alert">
            {children}
        </p>
    );
}

/** 表单字段外壳：标签、必填星号、弱提示与错误文字的统一排版。 */
export function FormField(props: FormFieldProps): React.JSX.Element {
    const { label, required, hint, error, errorId, className, children } =
        props;
    const caption = (
        <>
            {label}
            {required ? (
                <span className={styles.required} aria-hidden="true">
                    *
                </span>
            ) : null}
            {hint ? <span className={styles.hint}>{hint}</span> : null}
        </>
    );
    const errorText = error ? (
        <FormFieldError id={errorId}>{error}</FormFieldError>
    ) : null;

    if ('group' in props) {
        return (
            <fieldset
                className={clsx(styles.root, className)}
                disabled={props.disabled}
            >
                <legend className={styles.label}>{caption}</legend>
                {children}
                {errorText}
            </fieldset>
        );
    }
    return (
        <div className={clsx(styles.root, className)}>
            <label className={styles.label} htmlFor={props.htmlFor}>
                {caption}
            </label>
            {children}
            {errorText}
        </div>
    );
}
