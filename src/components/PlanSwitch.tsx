import { Segmented } from '@inkstone/ui';
import { PLANS, type PlanId } from '../data/plan';
import styles from './PlanSwitch.module.css';

const OPTIONS = PLANS.map(plan => ({ value: plan.id, label: plan.label }));

/**
 * 首页右下角的方案切换：浮在正文之外，评审时可以随时来回对比两套形态。
 * 用胶囊 Segmented 而不是自定义控件，选中与方向键切换都沿用组件库行为。
 */
export function PlanSwitch({
    plan,
    onChange,
}: {
    readonly plan: PlanId;
    readonly onChange: (next: PlanId) => void;
}): React.JSX.Element {
    return (
        <div className={styles.root}>
            <Segmented
                size="sm"
                shape="round"
                options={OPTIONS}
                value={plan}
                onChange={next => onChange(next as PlanId)}
                aria-label="切换首页方案"
            />
        </div>
    );
}
