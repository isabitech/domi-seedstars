import React from 'react';
import { Alert, Checkbox, Form, Select } from 'antd';
import type { FormInstance } from 'antd';
import type { Branch } from '../../hooks/Branches/useListBranches';
import { useGetPermissionCatalog } from '../../hooks/Users(Head Office - HO)/useGetPermissionCatalog';

type Role = 'HO' | 'BR' | 'admin';

/** Account type, assigned branches and responsibilities, used inside the user form. */
export const UserAccessFields: React.FC<{ form: FormInstance; branches: Branch[] }> = ({ form, branches }) => {
  const role = Form.useWatch('role', form) as Role | undefined;
  const { data: catalog = [] } = useGetPermissionCatalog();

  const optionsFor = (forRole?: Role) =>
    catalog.filter((item) => forRole === 'HO' || (forRole === 'BR' && item.scope === 'BR'));

  return (
    <>
      <Form.Item label="Account Type" name="role" rules={[{ required: true, message: 'Please select account type' }]}>
        <Select
          placeholder="Select account type"
          onChange={(next: Role) =>
            form.setFieldsValue({
              permissions: catalog.length ? optionsFor(next).filter((item) => !item.optIn).map((item) => item.key) : undefined,
            })
          }
          options={[
            { value: 'BR', label: 'Branch User' },
            { value: 'HO', label: 'Head Office User' },
            { value: 'admin', label: 'Head Office Admin' },
          ]}
        />
      </Form.Item>

      {role === 'BR' && (
        <Form.Item
          label="Assigned Branches"
          name="branchIds"
          rules={[{ required: true, type: 'array', min: 1, message: 'Please assign at least one branch' }]}
        >
          <Select
            mode="multiple"
            placeholder="Select one or more branches"
            optionFilterProp="label"
            options={branches.map((branch) => ({ value: branch._id, label: `${branch.name} (${branch.code})` }))}
          />
        </Form.Item>
      )}

      {role === 'admin' && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 24 }}
          message="Full access"
          description="A Head Office Admin can manage every branch, user and record, including Investment Information."
        />
      )}

      {(role === 'BR' || role === 'HO') && (
        <Form.Item
          label="Responsibilities"
          name="permissions"
          extra={role === 'HO' ? 'Head Office Users can enter every branch, but only perform the tasks ticked here.' : undefined}
        >
          <Checkbox.Group
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            options={optionsFor(role).map((item) => ({ value: item.key, label: item.label }))}
          />
        </Form.Item>
      )}
    </>
  );
};
