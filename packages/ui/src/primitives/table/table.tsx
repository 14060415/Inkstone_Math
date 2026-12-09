/** Table 包装：保留泛型行类型，作为 renderer 访问 antd 表格的唯一出口。 */
import React from 'react';
import { Table as AntdTable, type TableProps } from 'antd';

/**
 * 只做类型转发，不预设 size / pagination / scroll：现网两处调用点（CSV 与
 * Parquet 预览）的分页与密度是各自的数据规模决策，收成默认值会改变可见行为。
 *
 * 未转发 Table.Summary、Table.SELECTION_* 等静态成员（当前 0 处使用）。
 * 需要时在文件末尾用 Object.assign 挂上，不要改成 `export { Table } from 'antd'`，
 * 那会丢掉泛型参数的显式写法 `<Table<RowType>>`。
 */
export function Table<T extends object>(
    props: TableProps<T>
): React.JSX.Element {
    return <AntdTable<T> {...props} />;
}

export type { TableProps };
export type { TableColumnsType } from 'antd';
