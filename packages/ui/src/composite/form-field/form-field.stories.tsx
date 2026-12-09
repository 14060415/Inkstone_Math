import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox, Input } from '../../primitives/antd-anchors';
import { FormField, FormFieldError } from './form-field';

const meta = {
    title: '组件/组合组件/FormField',
    tags: ['status-draft'],
    component: FormField,
    parameters: {
        design: [
            {
                name: '表单输入',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=453-2184',
            },
            {
                name: '表单文本域',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=453-2189',
            },
            {
                name: '表单下拉选择',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=453-2192',
            },
        ],
    },
} satisfies Meta<typeof FormField>;

export default meta;
// 标签与控件要成对给出（htmlFor ↔ id），故事直接渲染，不走 args。
type Story = StoryObj;

export const Default: Story = {
    name: '默认',
    render: () => (
        <FormField label="项目名称" htmlFor="story-default">
            <Input id="story-default" />
        </FormField>
    ),
};
export const Required: Story = {
    name: '必填',
    render: () => (
        <FormField label="项目名称" htmlFor="story-required" required>
            <Input id="story-required" required />
        </FormField>
    ),
};
export const Hint: Story = {
    name: '提示',
    render: () => (
        <FormField label="项目描述" htmlFor="story-hint" hint="选填">
            <Input.TextArea id="story-hint" />
        </FormField>
    ),
};
export const Error: Story = {
    name: '错误',
    render: () => (
        <FormField
            label="项目名称"
            htmlFor="story-error"
            required
            error="名称不能为空"
            errorId="story-error-message"
        >
            <Input
                id="story-error"
                required
                status="error"
                aria-describedby="story-error-message"
            />
        </FormField>
    ),
};
/** 错误贴在组内出错的那一行下方：FormFieldError 单独使用，外观与字段错误一致。 */
export const RowError: Story = {
    name: '行内错误',
    render: () => (
        <FormField group label="环境变量">
            <Input
                aria-label="变量名"
                defaultValue="API_KEY"
                status="error"
                aria-describedby="story-row-error"
            />
            <FormFieldError id="story-row-error">变量名重复</FormFieldError>
            <Input aria-label="变量名" defaultValue="api_key" />
        </FormField>
    ),
};
export const Group: Story = {
    name: '控件组',
    render: () => (
        <FormField group label="研究领域" hint="可多选">
            <Checkbox.Group options={['生物', '化学', '材料']} />
        </FormField>
    ),
};
