/**
 * 确认弹窗：antd Modal + 取消 / 确认两个按钮的固定组合。
 *
 * 按钮顺序：取消在前，确认在后；`pending` 时确认按钮不可点并显示 loading；
 * `destructive` 让确认按钮使用危险色。正文排版（字号、行高）与错误提示在这里统一，
 * 调用方只传文案。外观与编辑项目等表单弹窗相同（Modal 的 sectioned）：页头带关闭按钮，
 * 底栏左侧可放提示、右侧是两个按钮，全程不画分隔线。其余弹窗直接用 `Modal`。
 */
import React, {
    useEffect,
    useRef,
    type PropsWithChildren,
    type ReactNode,
} from 'react';
import clsx from 'clsx';
import { Button } from '../../primitives/button/button';
import { Modal, ModalFooter } from '../../primitives/modal/modal';
import styles from './confirm-modal.module.css';

export interface ConfirmModalProps {
    readonly title: ReactNode;
    readonly confirmText: ReactNode;
    readonly cancelText: ReactNode;
    readonly pending?: boolean;
    readonly destructive?: boolean;
    /** 确认条件未满足（如未输入确认文字）时禁用确认按钮。 */
    readonly confirmDisabled?: boolean;
    /** 提交进行中不允许取消时禁用取消按钮。 */
    readonly cancelDisabled?: boolean;
    /** 打开后聚焦哪个按钮；破坏性操作通常先落在取消上。 */
    readonly initialFocus?: 'confirm' | 'cancel';
    /** 操作失败的提示，以 alert 播报。 */
    readonly error?: ReactNode;
    /** 底栏左侧的提示文案。 */
    readonly hint?: ReactNode;
    readonly className?: string;
    /** 默认带关闭按钮；必须在两个按钮之间做出选择的流程可以关掉。 */
    readonly showClose?: boolean;
    /** false 时点遮罩不关闭（只能用按钮或 Escape），用于不宜被误触取消的流程。 */
    readonly maskClosable?: boolean;
    /** 叠在其他高 z-index 浮层（如设置弹窗、Modal 内的 Modal）之上时使用。 */
    readonly zIndex?: number;
    /** 默认 420px；正文带输入框、勾选项等较多内容时放宽到 480px。 */
    readonly width?: number | string;
    readonly onConfirm: () => void;
    readonly onClose: () => void;
}

export function ConfirmModal({
    title,
    confirmText,
    cancelText,
    pending,
    destructive,
    confirmDisabled,
    cancelDisabled,
    initialFocus,
    error,
    hint,
    className,
    showClose = true,
    maskClosable = true,
    zIndex,
    width = 420,
    onConfirm,
    onClose,
    children,
}: PropsWithChildren<ConfirmModalProps>): React.JSX.Element {
    const cancelRef = useRef<HTMLButtonElement>(null);
    const confirmRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Modal 打开动画的首帧后才能可靠聚焦（与 antd 自身的焦点管理错开）。
        const frame = window.requestAnimationFrame(() => {
            if (initialFocus === 'cancel') {
                cancelRef.current?.focus();
            } else if (initialFocus === 'confirm') {
                confirmRef.current?.focus();
            } else {
                panelRef.current?.focus({ preventScroll: true });
            }
        });
        return () => window.cancelAnimationFrame(frame);
    }, [initialFocus]);

    const actions = [
        <Button
            key="cancel"
            ref={cancelRef}
            disabled={cancelDisabled}
            onClick={onClose}
        >
            {cancelText}
        </Button>,
        <Button
            key="confirm"
            ref={confirmRef}
            variant="primary"
            danger={destructive}
            loading={pending}
            disabled={pending || confirmDisabled}
            onClick={onConfirm}
        >
            {confirmText}
        </Button>,
    ];

    return (
        <Modal
            open
            chrome="sectioned"
            title={title}
            className={clsx(className, styles.panel)}
            closable={showClose}
            mask={maskClosable ? undefined : { closable: false }}
            zIndex={zIndex}
            width={width}
            panelRef={panelRef}
            onCancel={cancelDisabled ? undefined : onClose}
        >
            <div className={styles.body}>{children}</div>
            {error ? (
                <p className={styles.error} role="alert">
                    {error}
                </p>
            ) : null}
            <ModalFooter hint={hint}>{actions}</ModalFooter>
        </Modal>
    );
}
