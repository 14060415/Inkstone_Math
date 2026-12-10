import { Avatar, Button } from '@inkstone/ui';
import { ArrowUpRightIcon, InfoIcon, LogOutIcon } from '@inkstone/icons';
import inkCreditUrl from '../assets/brand/ink-credit.svg';
import inkstoneMarkUrl from '../assets/brand/inkstone-mark.svg';
import styles from './AccountMenu.module.css';

const INKSTONE_URL = 'https://discovery.intern-ai.org.cn/';
const POINTS_URL = 'https://discovery.intern-ai.org.cn/token-plan/points';
const ABOUT_URL = 'https://discovery-home.intern-ai.org.cn/';

/** 原型里的账号数据：真实产品由登录态注入。 */
const ACCOUNT = {
    name: '端砚用户',
    uid: '0013614',
    credit: '66,936.928',
} as const;

/**
 * 悬停侧栏账号区展开的账号面板：身份、墨点余额与两条入口。
 * 外框、圆角、阴影由 Popover 的浮层样式承担（appearance="content" 只去掉内边距），
 * 内部行距、字号、分隔线全部取 token。
 */
export function AccountPanel(): React.JSX.Element {
    return (
        <div className={styles.panel}>
            <div className={styles.identity}>
                <Avatar
                    size={32}
                    style={{
                        background: 'var(--brand-mark)',
                        color: 'var(--primary-foreground)',
                    }}
                >
                    砚
                </Avatar>
                <span className={styles.identityText}>
                    <span className={styles.name}>{ACCOUNT.name}</span>
                    <span className={styles.uid}>UID {ACCOUNT.uid}</span>
                </span>
            </div>

            <a
                className={styles.credit}
                href={POINTS_URL}
                target="_blank"
                rel="noopener noreferrer"
            >
                <span className={styles.creditLabel}>
                    <img
                        className={styles.creditIcon}
                        src={inkCreditUrl}
                        width={16}
                        height={16}
                        alt=""
                        aria-hidden="true"
                    />
                    墨点余额
                </span>
                <span className={styles.creditValue}>{ACCOUNT.credit}</span>
            </a>

            <div className={styles.menu}>
                <Button
                    variant="ghost"
                    size="sm"
                    block
                    href={INKSTONE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.row}
                    icon={
                        <img
                            className={styles.rowIcon}
                            src={inkstoneMarkUrl}
                            width={16}
                            height={16}
                            alt=""
                            aria-hidden="true"
                        />
                    }
                >
                    <span className={styles.rowLabel}>返回端砚</span>
                    <ArrowUpRightIcon size={14} aria-hidden="true" className={styles.rowChevron} />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    block
                    href={ABOUT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.row}
                    icon={<InfoIcon size={16} aria-hidden="true" />}
                >
                    <span className={styles.rowLabel}>关于我们</span>
                    <ArrowUpRightIcon size={14} aria-hidden="true" className={styles.rowChevron} />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    block
                    className={styles.row}
                    icon={<LogOutIcon size={16} aria-hidden="true" />}
                >
                    <span className={styles.rowLabel}>退出登录</span>
                </Button>
            </div>
        </div>
    );
}
