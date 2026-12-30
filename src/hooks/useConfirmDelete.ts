import { App } from 'antd';

/** Asks before deleting, with the full name so that the wrong person is not deleted by mistake. */
export const useConfirmDelete = () => {
  const { modal } = App.useApp();
  return (name: string, onDelete: () => Promise<unknown> | void, note = 'The record will move to the Recycle Bin, where it can be restored.') =>
    modal.confirm({
      title: `Are you sure you want to delete ${name}?`,
      content: note,
      okText: 'Yes, Delete',
      cancelText: 'Cancel',
      okButtonProps: { danger: true },
      onOk: onDelete,
    });
};
