import { MATERIAL_GROUPS, MATERIAL_INPUT_HINT } from '../data/materials';
import styles from './MaterialGuide.module.css';

/**
 * 附件按钮悬停展开的能力说明：这张表就是「模型对话框支持的输入材料」规范。
 * 只读 `MATERIAL_GROUPS`，不在这里另抄一份扩展名清单——规范一改，浮层跟着变。
 * 外框、圆角、阴影由 Popover 浮层承担（appearance="content" 去掉内边距），这里只管内部版式。
 */
export function MaterialGuide(): React.JSX.Element {
    return (
        <div className={styles.panel}>
            <p className={styles.title}>支持的输入材料</p>

            <dl className={styles.groups}>
                {MATERIAL_GROUPS.map(group => (
                    <div key={group.id} className={styles.row}>
                        <dt className={styles.label}>{group.label}</dt>
                        <dd className={styles.value}>
                            <span className={styles.extensions}>
                                {group.extensions.join('、')}
                            </span>
                            <span className={styles.usage}>{group.usage}</span>
                        </dd>
                    </div>
                ))}
            </dl>

            <p className={styles.hint}>{MATERIAL_INPUT_HINT}</p>
        </div>
    );
}
