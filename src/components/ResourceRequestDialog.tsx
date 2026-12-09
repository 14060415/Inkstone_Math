import { useEffect, useId, useState, type FormEvent } from 'react';
import { Button, Input, Modal, ModalFooter, useAppMessage } from '@inkstone/ui';
import styles from './ResourceRequestDialog.module.css';

export const RESOURCE_PROMPT_THRESHOLD = 400;

type FieldName = 'prompt' | 'description' | 'email';
type FieldErrors = Partial<Record<FieldName, string>>;

export interface ResourceRequestDialogProps {
    readonly open: boolean;
    /** 触发申请时的原始输入；打开弹窗时完整回填，用户仍可修改。 */
    readonly initialPrompt: string;
    readonly onClose: () => void;
    /** 申请成功后清理输入区；只提交申请，不启动 Agent 任务。 */
    readonly onSubmitted: () => void;
}

function validateEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value);
}

export function ResourceRequestDialog({
    open,
    initialPrompt,
    onClose,
    onSubmitted,
}: ResourceRequestDialogProps): React.JSX.Element {
    const message = useAppMessage();
    const formId = useId();
    const [prompt, setPrompt] = useState(initialPrompt);
    const [description, setDescription] = useState('');
    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState<FieldErrors>({});

    useEffect(() => {
        if (!open) return;
        setPrompt(initialPrompt);
        setDescription('');
        setEmail('');
        setErrors({});
    }, [initialPrompt, open]);

    const clearError = (field: FieldName): void => {
        setErrors(current => ({ ...current, [field]: undefined }));
    };

    const submit = (event: FormEvent<HTMLFormElement>): void => {
        event.preventDefault();
        const nextErrors: FieldErrors = {};
        if (!prompt.trim()) nextErrors.prompt = '请填写需要申请资源的研究 Prompt。';
        if (!description.trim()) nextErrors.description = '请说明资源用途、预计规模或运行时长。';
        if (!email.trim()) nextErrors.email = '请留下接收审批结果的邮箱。';
        else if (!validateEmail(email.trim())) nextErrors.email = '邮箱格式不正确，请检查 @ 符号前后。';

        if (Object.keys(nextErrors).length) {
            setErrors(nextErrors);
            return;
        }

        /* Demo 不接后端：校验通过即完成一次可感知的申请闭环，但不放行高资源任务。 */
        onSubmitted();
        onClose();
        message.success(`资源申请已提交，审批结果将发送至 ${email.trim()}`);
    };

    return (
        <Modal
            open={open}
            chrome="sectioned"
            width={640}
            title="申请额外资源"
            onCancel={onClose}
        >
            <form id={formId} className={styles.form} noValidate onSubmit={submit}>
                <p className={styles.intro}>
                    当前请求可能需要大规模计算、长时间运行或额外存储。请补充资源需求，审批通过前不会启动任务。
                </p>

                <div className={styles.field}>
                    <div className={styles.labelRow}>
                        <label className={styles.label} htmlFor={`${formId}-prompt`}>
                            研究 Prompt <span className={styles.required} aria-hidden="true">*</span>
                        </label>
                        <span className={styles.fieldMeta}>
                            {prompt.length} 字 · Demo 阈值 {RESOURCE_PROMPT_THRESHOLD} 字
                        </span>
                    </div>
                    <Input.TextArea
                        id={`${formId}-prompt`}
                        value={prompt}
                        required
                        autoSize={{ minRows: 4, maxRows: 8 }}
                        aria-label="需要申请资源的研究 Prompt"
                        aria-invalid={Boolean(errors.prompt)}
                        aria-describedby={errors.prompt ? `${formId}-prompt-error` : undefined}
                        onChange={event => {
                            setPrompt(event.target.value);
                            clearError('prompt');
                        }}
                    />
                    {errors.prompt ? (
                        <p id={`${formId}-prompt-error`} className={styles.error} role="alert">
                            {errors.prompt}
                        </p>
                    ) : null}
                </div>

                <div className={styles.field}>
                    <label className={styles.label} htmlFor={`${formId}-description`}>
                        资源申请描述 <span className={styles.required} aria-hidden="true">*</span>
                    </label>
                    <Input.TextArea
                        id={`${formId}-description`}
                        value={description}
                        required
                        autoFocus
                        autoSize={{ minRows: 3, maxRows: 5 }}
                        placeholder="例如：需要批量验证 2,000 组参数，预计运行 6 小时，希望申请额外计算额度。"
                        aria-invalid={Boolean(errors.description)}
                        aria-describedby={errors.description ? `${formId}-description-error` : undefined}
                        onChange={event => {
                            setDescription(event.target.value);
                            clearError('description');
                        }}
                    />
                    {errors.description ? (
                        <p id={`${formId}-description-error`} className={styles.error} role="alert">
                            {errors.description}
                        </p>
                    ) : null}
                </div>

                <div className={styles.field}>
                    <label className={styles.label} htmlFor={`${formId}-email`}>
                        联系邮箱 <span className={styles.required} aria-hidden="true">*</span>
                    </label>
                    <Input
                        id={`${formId}-email`}
                        type="email"
                        value={email}
                        required
                        autoComplete="email"
                        placeholder="name@example.com"
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? `${formId}-email-error` : undefined}
                        onChange={event => {
                            setEmail(event.target.value);
                            clearError('email');
                        }}
                    />
                    {errors.email ? (
                        <p id={`${formId}-email-error`} className={styles.error} role="alert">
                            {errors.email}
                        </p>
                    ) : null}
                </div>

                <ModalFooter hint="Demo：仅演示申请流程，不会真实提交或启动任务。">
                    <Button htmlType="button" variant="secondary" onClick={onClose}>
                        取消
                    </Button>
                    <Button htmlType="submit" variant="primary">
                        提交资源申请
                    </Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
